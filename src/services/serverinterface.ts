import type { Order } from "../utils/types.js";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import type { EventService } from "./eventservice.js";
import type { AppProfile } from "../utils/types.js";

export class ServerInterface {
    socket: Socket | null = null;
    host: string | null = null;
    profile: AppProfile | null = null;
    eventer: EventService;

    constructor(eventer: EventService) {
        this.socket = null;
        this.host = null;
        this.profile = null;
        this.eventer = eventer;
    }

    connect(host: string, profile: AppProfile): boolean {
        try {
            this.profile = profile;
            this.socket = io(host, {
                auth: {
                    appid: this.profile.appid,
                    mode: this.profile.mode
                },
                transports: ["websocket"],
                reconnection: false,
                reconnectionAttempts: 3,
                reconnectionDelay: 1000
            });

            if (this.socket) {
                this.registerHandlers();
                return this.socket.connected;
            }
            return false;

        } catch (error) {
            console.error(error);
            return false;
        }
    }

    isConnected(): boolean {
        return this.socket?.connected ?? false;
    }

    private registerHandlers() {
        try {
            this.socket?.on("connect", () => {
                console.log("socket connected for appid" + this.socket?.id + "-" + this.profile?.appid + "-" + this.socket?.recovered);
                this.eventer.eventDispatch('isConnected', { connected: this.isConnected() });
                if (this.profile?.mode === 'REPLAY' || this.profile?.mode === 'HISTORY')
                    this.setupReplaySession();
                else
                    this.getExpiries();
            });

            this.socket?.on("connect_error", (error: any) => {
                console.log("connection error for appid" + this.socket?.id + "-" + this.profile?.appid + "-" + error.message);
                if (this.socket?.active)
                    console.log("connection error reconnection to be tried " + this.socket?.id);
                else
                    console.log("No reconnection " + error.message);
                this.eventer.eventDispatch('isConnected', { connected: this.isConnected() });
            });

            this.socket?.on("disconnect", (reason: any) => {
                //bottom_btns[0].disabled = false;
                console.log("disconnected for socketid-appid " + this.socket?.id + "-" + this.profile?.appid + "-" + reason);
                this.eventer.eventDispatch('isConnected', { connected: this.isConnected() });
            });

            this.socket?.on("history", (data: any) => {
                this.eventer.eventDispatch("history", data);
            });

            this.socket?.on("historyv2", (data: any) => {
                this.eventer.eventDispatch("historyv2", data);
            });

            this.socket?.on("quote", (q: any) => {
                this.eventer.eventDispatch("quote", q);
            });

            this.socket?.on("IDX", (q: any) => {
                this.eventer.eventDispatch("quote", q);
            });

            this.socket?.on("FUT", (q: any) => {
                this.eventer.eventDispatch("quote", q);
            });

            this.socket?.on("OPT", (q: any) => {
                this.eventer.eventDispatch("quote", q);
            });

            this.socket?.on("order", (exorder: Order) => {
                if (exorder.sub?.appid === this.profile?.appid)
                    this.eventer.eventDispatch('order', exorder);
            });

            this.socket?.on("orderbook", (orders: Order[]) => {
                this.eventer.eventDispatch('orderbook', orders);
            });

            this.socket?.on("positions", (positions: any[]) => {
                this.eventer.eventDispatch('positions', positions);
            });

            this.socket?.on("exit", (response: string) => {
                if (response === 'user initiated') {
                    let href = window.location.href;
                    href = href.endsWith('&reconnect=false') ? href : href + '&reconnect=false';
                    window.location.assign(href);
                }
            });

            this.socket?.on("hb", (resp: any) => {
                this.eventer.eventDispatch('heartbeat', { connected: resp?.socket === 1 });
            });

            this.socket?.on("expiries", (expiries: any) => {
                this.eventer.eventDispatch('expiries', expiries);
            });
        }
        catch (error) {
            console.log(error);
        }
    }

    start() {
        this.emit('startv2', {
            simStartTime: this.profile?.startTime,
            stockCode: this.profile?.stockCode,
            fExpiry: this.profile?.fExpiry,
            oExpiries: this.profile?.oExpiries,
        });
    }

    disconnect() {
        this.socket?.disconnect();
    }

    setupReplaySession() {
        this.emit('session', { startTime: this.profile?.startTime, speed: 1 });
    }

    getExpiries(): void {
        this.emit('expiries', this.profile?.stockCode);
    }

    history(request: any): void {
        if (['HISTORY', 'REPLAY'].includes(this.profile?.mode!))
            this.emit('history', request);
        else
            this.emit('historyv2', request);
    }

    subscribe(symbols: string[]) {
        this.emit('subscribev2', symbols);
    }

    unsubscribe(symbols: string[]) {
        this.emit('unsubscribev2', symbols);
    }

    submitOrders(orders: Order[]) {
        this.emit('newordersv2', orders);
    }

    orderbook() {
        this.emit('orderbook', this.profile?.stockCode);
    }

    positions() {
        this.emit('positions', this.profile?.stockCode);
    }

    cancelOrder(orderid: string) {
        this.emit('cancel', orderid);
    }

    brokerlogin(authcode: string) {
        this.emit('authenticate', authcode);
    }

    exit() {
        this.emit('exit', 'exit');
    }

    private emit(event: string, data: any) {
        this.socket?.emit(event, data);
    }
}