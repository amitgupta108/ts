import { TPWebApp } from './app.js';
import { NavBar } from '../comp/navbar.js';
import { OptionChain } from '../entity/optionchain.js';
import { OrderWindow } from '../comp/orderwindow.js';
import { Layout } from "./layout.js";
import { Positions } from '../comp/positions.js';
import { Floater } from '../comp/html/floater.js';
import { tg_1_id, tg_2_id, tg_3_id, tg_1_tabs, tg_3_tabs } from '../utils/constants.js';
import { EventService } from '../services/eventservice.js';

import type { AppProfile, EventMessage, Order } from '../utils/types.js';
import { OrderList } from '../comp/orderlist.js';

import { TVChart } from '../entity/tvchart.js';
import type { UIComponent } from '../utils/interfaces.js';
import { Bar } from '../comp/bar.js';

export class UIApp {
    parent: TPWebApp;
    profile?: AppProfile;
    navbar: NavBar;
    infobar: Bar;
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
        this.layout = new Layout([tg_1_id, tg_2_id, tg_3_id]);
        this.navbar = new NavBar('nav-bar', this);
        this.infobar = new Bar('left-top-pane', this);
    }

    init(profile: AppProfile, isConnected: boolean) {
        if (this.apploaded)
            return;

        this.profile = profile;
        this.eventer = this.parent.eventer;
        this.navbar.init(profile);
        this.navbar.connected(isConnected);

        this.eventer.addEventListener('infobar', (e: CustomEventInit<EventMessage>) => {
            if (e.detail?.key === 'authcode') {
                this.parent.brokerlogin(e.detail.value! as string);
            }
        })
        this.infobar.init();

        const tg_2_tabs = profile.oExpiries!;
        this.layout.init([tg_1_tabs, tg_2_tabs, tg_3_tabs], this.eventer);
        this.tg1_load(tg_1_tabs);
        this.tg2_load(tg_2_tabs);
        this.tg3_load(tg_3_tabs);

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
        this.eventer?.addEventListener(`${tg_2_id}_tgpanel`, (event: CustomEventInit<EventMessage>) => {
            const msg = event.detail as EventMessage;
            if (msg.key === 'load-btn')
                this.parent.subscribe([`${this.profile!.stockCode}#optionchain#${msg.value}`] as string[]);
        });
    }

    private tg3_load(labels: string[]) {
        const tg3_tab1 = new Positions(`${tg_3_id}_${labels[0]}_content`, this);
        this.tg_3_components.push(tg3_tab1);
        tg3_tab1.init();

        const tg3_tab2 = new OrderList(`${tg_3_tabs[1]}`, `${tg_3_id}_${labels[1]}_content`, this);
        this.tg_3_components.push(tg3_tab2);
        tg3_tab2.init();

        this.eventer?.addEventListener(`${tg_3_id}_tgpanel`, (event: CustomEventInit<EventMessage>) => {
            const msg = event.detail as EventMessage;
            if (msg.key === 'load-btn')
                this.parent.orderbook();
            else if (msg.key === 'run-btn')
                this.parent.positions();
        });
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

    submitOrders(orders: Order[]) {
        this.parent.submitOrders(orders);
    }

    cancelOrder(orderid: string) {
        this.parent.cancelOrder(orderid);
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

    filterOrders(shortname: string) {
        //this.orderlist?.filterOrders(shortname);
        this.layout.getPositionsGroup().switchTabs('Orderbook');
    }
}