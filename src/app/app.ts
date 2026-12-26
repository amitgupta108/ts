import { ServerInterface } from '../services/serverinterface.js';
import type { AppProfile, Order } from '../utils/types.js';
import { UIApp } from './ui.js';
import { host } from '../utils/constants.js';
import { EventService } from '../services/eventservice.js';
import { Authorizer } from '../services/auth.js';

export class TPWebApp {
	private serverRef: ServerInterface;
	profile: AppProfile | undefined;
	uiApp: UIApp;
	eventer: EventService;
	initialized: boolean = false;

	constructor() {
		this.uiApp = new UIApp(this);
		this.eventer = new EventService();
		this.serverRef = new ServerInterface(this.eventer);
	}

	async init(id: string, reconnect: boolean = true): Promise<boolean> {
		if (!this.initialized) {
			this.profile = await this.loadProfile(id);
			if (!this.profile)
				return this.initialized;

			this.eventer.init(this.profile);
			this.uiApp.init(this.profile!);
			this.initialized = true;

			if (reconnect)
				this.connect();
		}
		return this.initialized;
	}

	async loadProfile(id: string) {
		const auth = new Authorizer();
		return await auth.loadAppProfile(id);
	}

	connect(): void {
		if (!this.profile) {
			console.error("No profile found, cannot connect");
			return;
		}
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

	getExpiries(): string[] {
		if (!this.profile) {
			console.error("No profile found, cannot start session");
			return [];
		}
		this.serverRef.getExpiries();
		return [];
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