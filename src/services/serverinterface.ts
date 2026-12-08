import type { HistoryRequest, Order } from "../utils/types.js";
import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";
import { Eventer } from "./eventservice.js";
import type { AppProfile } from "../utils/types.js";
import type { UIApp } from "../app/ui.js";

export class ServerInterface {
    socket: Socket | null = null;
    host: string | null = null;
    profile: AppProfile | null = null;
    uiApp: UIApp;

    constructor(uiApp: UIApp) {
        this.socket = null;
        this.host = null;
        this.profile = null;
        this.uiApp = uiApp;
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

                Eventer.eventDispatch('isConnected', { connected: this.isConnected() });
            });

            this.socket?.on("connect_error", (error: any) => {
                console.log("connection error for appid" + this.socket?.id + "-" + this.profile?.appid + "-" + error.message);
                if (this.socket?.active)
                    console.log("connection error reconnection to be tried " + this.socket?.id);
                else
                    console.log("No reconnection " + error.message);
                Eventer.eventDispatch('isConnected', { connected: this.isConnected() });
            });

            this.socket?.on("disconnect", (reason: any) => {
                //bottom_btns[0].disabled = false;
                console.log("disconnected for socketid-appid " + this.socket?.id + "-" + this.profile?.appid + "-" + reason);
                Eventer.eventDispatch('isConnected', { connected: this.isConnected() });
            });

            this.socket?.on("historyv2", (data: any) => {
                Eventer.eventDispatch("historyv2", data);
            });

            this.socket?.on("quote", (q: any) => {
                Eventer.eventDispatch("quote", q);
            });

            this.socket?.on("IDX", (q: any) => {
                Eventer.eventDispatch("quote", q);
            });

            this.socket?.on("FUT", (q: any) => {
                Eventer.eventDispatch("quote", q);
            });

            this.socket?.on("OPT", (q: any) => {
                Eventer.eventDispatch("quote", q);
            });

            this.socket?.on("order", (exorder: any) => {
                if (exorder.appid === this.profile?.appid)
                    Eventer.eventDispatch('order', exorder);
            });

            this.socket?.on("orderbook", (orders: any[]) => {
                Eventer.eventDispatch('orderbook', orders);
            });

            this.socket?.on("exit", (response: string) => {
                if (response === 'user initiated')
                    window.location.reload();
            });

            this.socket?.on("hb", (resp: any) => {
                Eventer.eventDispatch('heartbeat', { connected: resp?.order_socket === 1 });
            });

            this.socket?.on("expiries", (expiries: any) => {
                Eventer.eventDispatch('expiries', expiries);
            });


            this.socket?.on("stream", (response: string) => {
                if (response === "paused")
                    this.uiApp.notifyServerEvent({ name: "resumeStream", detail: "paused" });
                else if (response === "resumed")
                    this.uiApp.notifyServerEvent({ name: "stopStream", detail: "resumed" });
                else if (response === "started") {
                    this.uiApp.notifyServerEvent({ name: "startStream", detail: "started" });
                }
            });
        }
        catch (error) {
            console.log(error);
        }
    }

    start() {
        this.emit('startv2', {
            simStartTime: this.profile?.simStartTime,
            stockCode: this.profile?.stockCode,
            fExpiry: this.profile?.fExpiry,
            oExpiries: this.profile?.oExpiries,
        });
    }

    expiries(): void {
        this.emit('expiries', this.profile?.stockCode);
    }

    history(request: any): void {
        this.emit('historyv2', request);
    }

    subscribe(symbols: string[]) {
        this.emit('subscribev2', symbols);
    }

    unsubscribe(symbols: string[]) {
        this.emit('unsubscribev2', symbols);
    }

    submitOrders(orders: Order[]) {
        this.emit('order', orders);
    }

    orderbook() {
        this.emit('orderbook', this.profile?.stockCode);
    }

    cancelOrder(orderid: string) {
        this.emit('cancel', orderid);
    }

    exit() {
        this.emit('exit', 'exit');
    }

    private emit(event: string, data: any) {
        this.socket?.emit(event, data);
    }
}