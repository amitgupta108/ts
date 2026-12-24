import { ServerInterface } from '../services/serverinterface.js';
import type { AppProfile, Order } from '../utils/types.js';
import { UIApp } from './ui.js'
import { host } from '../utils/constants.js';
import { GreeksCalculator } from '../services/greeks.js';
import { EventService } from '../services/eventservice.js';

export class TPWebApp {

    private serverRef: ServerInterface;
    profile?: AppProfile;
    uiApp: UIApp;
    eventer: EventService;
    initialized: boolean = false;

    constructor() {
        this.uiApp = new UIApp(this);
        this.eventer = new EventService();
        this.serverRef = new ServerInterface(this.eventer);
    }

    init(profile: AppProfile): void {
        this.profile = profile;

        this.uiApp.init(profile);
        this.eventer.init(profile);

        this.initialized = true;
    }

    connect(): void {
        if (this.initialized)
            this.serverRef.connect(host, this.profile!);
    }

    disconnect() {
        this.serverRef.disconnect();
    }

    start() {
        if (!this.profile) {
            console.error("No profile found, cannot start session");
            return;
        }
        this.serverRef?.start();
    }

    expiries(): void {
        if (!this.profile) {
            console.error("No profile found, cannot start session");
            return;
        }
        this.serverRef?.expiries();
    }

    history(request: any) {
        if (!this.profile) {
            console.error("No profile found, cannot start session");
            return;
        }
        this.serverRef?.history(request);
    }

    subscribe(symbols: string[]) {
        this.serverRef?.subscribe(symbols);
    }

    unsubscribe(symbols: string[]) {
        this.serverRef?.unsubscribe(symbols);
    }

    submitOrders(orders: Order[]) {
        this.serverRef?.submitOrders(orders);
    }

    orderbook() {
        this.serverRef?.orderbook();
    }

    positions() {
        this.serverRef?.positions();
    }

    cancelOrder(orderid: string) {
        this.serverRef?.cancelOrder(orderid);
    }

    brokerlogin(authcode: string) {
        this.serverRef?.brokerlogin(authcode);
    }

    exit() {
        this.serverRef.exit();
    }
}