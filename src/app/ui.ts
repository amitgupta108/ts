import { TPWebApp } from './app.js';
import { NavBar } from '../comp/navbar.js';
import { OptionChain } from '../entity/optionchain.js';
import { OrderWindow } from '../comp/orderwindow.js';
import { Layout } from "./layout.js";
import { Positions } from '../comp/positions.js';
import { Floater } from '../comp/html/floater.js';
import { tg_1_id, tg_2_id, tg_3_id } from '../utils/constants.js';
import { EventService } from '../services/eventservice.js';

import type { AppProfile, ChartRequest, ORDERACTION, Order } from '../utils/types.js';
import { OrderList } from '../comp/orderlist.js';

import { TVChart } from '../entity/tvchart.js';
import type { UIComponent } from '../utils/interfaces.js';

export class UIApp {
    parent: TPWebApp;
    profile?: AppProfile;
    navbar: NavBar;
    layout: Layout;
    tg_1_components: UIComponent[] = [];
    tg_2_components: UIComponent[] = [];
    tg_3_components: UIComponent[] = [];
    floater_chart?: Floater;
    order_window?: OrderWindow;
    apploaded: boolean = false;
    eventer?: EventService;

    constructor(parent: TPWebApp) {
        this.parent = parent;
        this.layout = new Layout([tg_1_id, tg_2_id, tg_3_id], this);
        this.navbar = new NavBar('nav-bar', this);
    }

    init(profile: AppProfile, isConnected: boolean) {
        if (this.apploaded)
            return;

        this.profile = profile;
        this.eventer = this.parent.eventer;
        this.navbar.init(profile);
        this.navbar.connected(isConnected);

        const tg_1_tabs = ["Chart1", "Chart2"];
        const tg_2_tabs = profile.oExpiries!;
        const tg_3_tabs = ["Positions", "Orderbook", "NetPosition"];
        this.layout.init(profile, [tg_1_tabs, tg_2_tabs, tg_3_tabs]);
        this.tg1_load(tg_1_tabs);
        this.tg2_load(tg_2_tabs);
        //this.tg3_load();

        this.order_window = new OrderWindow('order-window', this);
        this.order_window.init();

        this.apploaded = true;
    }

    connect() {
        this.parent.connect(this.profile!);
    }

    private tg1_load(labels: string[]) {
        const tg1_tab1 = new TVChart(`${tg_1_id}_${labels[0]}_content`, this);
        this.tg_1_components.push(tg1_tab1);
        tg1_tab1.init();

        const tg1_tab2 = new TVChart(`${tg_1_id}_${labels[1]}_content`, this);
        this.tg_1_components.push(tg1_tab2);
        tg1_tab2.init();
    }

    private tg2_load(labels: string[]) {
        const tg2_tab1 = new OptionChain('current', labels[0]!, `${tg_2_id}_${labels[0]}_content`, this);
        this.tg_2_components.push(tg2_tab1);
        tg2_tab1.init();

        if (labels[1]) {
            const tg2_tab2 = new OptionChain('next', labels[1], `${tg_2_id}_${labels[1]}_content`, this);
            this.tg_2_components.push(tg2_tab2)
            tg2_tab2.init();
        }
    }

    private tg3_load(labels: string[]) {
        const tg3_tab1 = new Positions(`${tg_3_id}_${labels[0]}_content`, this);
        this.tg_3_components.push(tg3_tab1);
        tg3_tab1.init();

        const tg3_tab2 = new OrderList('ORDERLIST', `${tg_3_id}_${labels[1]}_content`, this);
        this.tg_3_components.push(tg3_tab2);
        tg3_tab2.init();
    }

    getProfileProperty(property: "stockCode" | "fExpiry" | "oExpiries" | "appid"): number | string | undefined | string[] {
        return this.profile?.[property];
    }

    getSymbolsByNames(names: ('IDX' | 'FUT')[]) {
        let symbols: string[] = [];
        for (const n of names) {
            if (n === 'IDX' && this.profile!.stockCode !== 'CRUDEOIL')
                symbols.push(this.profile!.stockCode);
            else if (n === 'FUT')
                symbols.push(this.profile!.stockCode + this.profile!.fExpiry + 'FUT');
        }
        return symbols;
    }

    requestHistory(symbols: string[]) {
        const req: any = {
            startTime: this.profile!.lookbackstart,
            endTime: this.profile!.lookbackend,
            interval: '5minute'
        };
        this.parent.history({ ...req, symbols: symbols });
    }

    subscribeSymbols(symbols: string[]) {
        this.parent.subscribe(symbols);
    }

    newOrder(symbol: string, action: string) {
        this.order_window?.newOrder(symbol, action as ORDERACTION);
    }

    newOrderMulti(symbol: string, action: ORDERACTION, quantity: number) {
        this.order_window?.createOrder(symbol, action, quantity);
        (document.getElementById('order-window') as HTMLDivElement).style.display = 'none';
    }

    submitOrders(orders: Order[]) {
        this.parent.submitOrders(orders);
    }

    orderbook() {
        this.layout.getPositionsGroup().switchTabs('Orderbook');
        this.parent.orderbook();
    }

    cancelOrder(orderid: string) {
        this.parent.cancelOrder(orderid);
    }

    requestExpiries() {
        this.parent.expiries();
    }

    newFloatingChart() {
        this.floater_chart = this.layout.newFloater('floating-chart-pane',
            { top: 60, left: 40, width: 800, height: 600, isResizable: true, isDraggable: true });
        this.floater_chart.addComponent(new TVChart('big-chart', this), 'Floating Chart');
        this.floater_chart.init();
        this.floater_chart.display(true);
    }

    exit() {
        this.parent.exit();
    }
    /*------------------------------------------------------------------------------------------------------------------------------------*/
    start() {
        const symbols: string[] = [
            this.profile!.stockCode + this.profile!.fExpiry + 'FUT',
            'NIFTY',
            'VIX'
        ];
        this.requestHistory(symbols);
        //this.parent.start();
    }

    showOrderWindow() {
        this.order_window?.show();
    }

    hideOrderWindow() {
        this.order_window?.hide();
    }

    private loadStrategyChart() {
        this.layout.getChartGroup().switchTabs('Chart2');
        const expiry = this.layout.getOCGroup().getActiveTabLabel()

        const symbols: string[] = OptionChain.optionChains.get(expiry)!.getHighlightedRowSymbols();
        const requests = this.chartRequests(symbols);
        //this.options_chart?.load(requests);
        this.requestHistory(symbols);
    }

    notifyEvent(event: Event, tg_id: string) {
        if (tg_id === tg_1_id) {
            const clicked = event.target as HTMLButtonElement;
            if (clicked.innerText.toUpperCase() === 'C')
                this.requestHistory([this.profile!.stockCode + this.profile!.fExpiry + 'FUT']);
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

    filterOrders(shortname: string) {
        //this.orderlist?.filterOrders(shortname);
        this.layout.getPositionsGroup().switchTabs('Orderbook');
    }

    private chartRequests(symbols: string[]) {
        const requests: ChartRequest[] = [];

        symbols.forEach((symbol, i) => {
            requests.push({
                symbol: symbol as string, visible: true, paneIndex: 0 as number,
                pricescale: ((i + 1) % 2) == 0 ? 'left' : 'right'
            });
        });
        return requests;
    }
}