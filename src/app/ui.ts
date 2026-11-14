import { TPWebApp } from './app.js';
import { NavBar } from '../comp/navbar.js';
import { HistoryChart, StrategyChart } from '../entity/chart.js';
import { OptionChain } from '../entity/optionchain.js';
import { OrderWindow } from '../comp/orderwindow.js';
import { Layout } from "./layout.js";
import { Positions } from '../comp/positions.js';
import { Floater } from '../comp/html/floater.js';
import { FloaterDefault, tg_1_id, tg_2_id, tg_3_id } from '../utils/constants.js';

import type { AppProfile, ChartRequest, HistoryRequest, ORDERACTION, Order } from '../utils/types.js';
import type { PriceScaleId } from "openalgo-charts"
import { OrderList } from '../comp/orderlist.js';
import { TVChart } from '../entity/tvchart.js';

export class UIApp {
    parent: TPWebApp;
    profile?: AppProfile;
    navbar: NavBar;
    layout: Layout;
    futures_chart?: HistoryChart;
    options_chart?: StrategyChart;
    floater_chart?: Floater;
    c_optionchain?: OptionChain;
    n_optionchain?: OptionChain;
    order_dialog?: OrderWindow;
    positions?: Positions;
    orderlist?: OrderList;
    apploaded: boolean = false;

    constructor(parent: TPWebApp) {
        this.parent = parent;
        this.layout = new Layout(this);
        this.navbar = new NavBar('nav-bar', this);
    }

    init(profile: AppProfile, isConnected: boolean) {

        if (this.apploaded)
            return;

        this.profile = profile;
        this.navbar.init(profile);
        this.layout.init(profile);

        this.navbar.connected(isConnected);
        this.futures_chart = new HistoryChart(this.layout.getChartGroup().getContentPane('Chart1')!);
        this.options_chart = new StrategyChart(this.layout.getChartGroup().getContentPane('Chart2')!);

        const chart_reqs: ChartRequest[] = [
            { symbol: this.profile!.stockCode + this.profile!.fExpiry + 'FUT', priceScaleId: "right", paneIndex: 0, visible: true },
            { symbol: this.profile!.stockCode, priceScaleId: "right", paneIndex: 1, visible: true },
            { symbol: 'INDVIX', priceScaleId: "left", paneIndex: 0, visible: true }
        ];

        this.futures_chart?.load(chart_reqs);

        const expiry1 = this.profile!.oExpiries![0]! as string;
        const expiry2 = this.profile!.oExpiries?.at(1) as string;

        this.c_optionchain = new OptionChain('current', expiry1, `${tg_2_id}_${expiry1}_content`, this);
        this.c_optionchain.init();
        if (expiry2) {
            this.n_optionchain = new OptionChain('next', expiry2, `${tg_2_id}_${expiry2}_content`, this);
            this.n_optionchain.init();
        }

        this.order_dialog = new OrderWindow('order-window', this);
        this.order_dialog?.init();

        this.positions = new Positions(`${tg_3_id}_Positions_content`, this);
        this.positions.init();

        this.orderlist = new OrderList(`${tg_3_id}_Orderbook_content`, this);
        this.orderlist.init();

        this.apploaded = true;
    }

    start() {
        this.requestInitialHistory();
        this.parent.start();
    }

    submitOrders(orders: Order[]) {
        this.parent.submitOrders(orders);
    }

    private loadStrategyChart() {
        this.layout.getChartGroup().switchTabs('Chart2');
        const expiry = this.layout.getOCGroup().getActiveTabLabel()

        const symbols: string[] = OptionChain.optionChains.get(expiry)!.getHighlightedRowSymbols();

        const requests = this.chartRequests(symbols);
        this.options_chart?.load(requests);

        const hist_requests = this.historyRequests(symbols);
        this.parent.history(hist_requests);
    }

    newOrder(symbol: string, action: string) {
        this.order_dialog?.newOrder(symbol, action as ORDERACTION);
    }

    newOrderMulti(symbol: string, action: ORDERACTION, quantity: number) {
        this.order_dialog?.createOrder(symbol, action, quantity);
        (document.getElementById('order-window') as HTMLDivElement).style.display = 'none';
    }

    showOrderWindow() {
        this.order_dialog?.show();
    }

    hideOrderWindow() {
        this.order_dialog?.hide();
    }

    notifyEvent(event: Event, tg_id: string) {
        if (tg_id === tg_1_id) {
            const clicked = event.target as HTMLButtonElement;
            if (clicked.innerText.toUpperCase() === 'C')
                this.requestInitialHistory();
            else if (clicked.innerText === '>')
                this.newFloatingChart();
        }
        else if (tg_id === tg_2_id) {
            const clicked = event.target as HTMLButtonElement;
            if (clicked.innerText.toUpperCase() === 'C')
                this.requestExpiries();
        }
        else if (tg_id === tg_3_id) {
            const clicked = event.target as HTMLButtonElement;
            if (clicked.innerText.toUpperCase() === 'C')
                this.orderbook();
        }
    }

    notifyServerEvent(e: { name: string, detail: string }) {


    }

    isBasketEnabled() {
        return this.layout.getOCGroup().isBasketEnabled();
    }

    disableBasketToggle(flag: boolean) {
        this.layout.getOCGroup().disableBasketToggle(flag);
    }

    getProfileProperty(property: "stockCode" | "fExpiry" | "appid"): number | string | undefined | string[] {
        return this.profile?.[property];
    }

    orderbook() {
        this.layout.getPositionsGroup().switchTabs('Orderbook');
        this.parent.orderbook();
    }

    filterOrders(shortname: string) {
        this.orderlist?.filterOrders(shortname);
        this.layout.getPositionsGroup().switchTabs('Orderbook');
    }

    cancelOrder(orderid: string) {
        this.parent.cancelOrder(orderid);
    }

    exit() {
        this.parent.exit();
    }

    connect() {
        this.parent.connect(this.profile!);
    }

    private newFloatingChart() {
        this.floater_chart = this.layout.newFloater('floating-chart-pane',
            { top: 60, left: 40, width: 800, height: 600, isResizable: true, isDraggable: true });
        this.floater_chart.addComponent(new TVChart('big-chart', this), 'Floating Chart');
        this.floater_chart.init();
        this.floater_chart.display(true);
    }

    private chartRequests(symbols: string[]) {
        const requests: ChartRequest[] = [];

        symbols.forEach((symbol, i) => {
            requests.push({
                symbol: symbol as string, visible: true, paneIndex: 0 as number,
                priceScaleId: ((i + 1) % 2) == 0 ? 'left' : 'right' as PriceScaleId
            });
        });
        return requests;
    }

    private historyRequests(symbols: string[]) {
        const req: any = {
            stockCode: this.profile!.stockCode,
            startTime: this.profile!.lookbackstart,
            endTime: this.profile!.lookbackend,
            fExpiry: this.profile!.fExpiry,
            interval: '5minute'
        };
        const requests: HistoryRequest[] = [];

        for (const symbol of symbols) {
            requests.push({ ...req, symbol: symbol as string });
        }
        return requests;
    }

    private requestInitialHistory() {
        const history_requests = this.historyRequests([
            this.profile!.stockCode + this.profile!.fExpiry + 'FUT',
            this.profile!.stockCode,
            'INDVIX'
        ]);
        this.parent.history(history_requests);
    }

    private requestExpiries() {
        this.parent.expiries();
    }
}