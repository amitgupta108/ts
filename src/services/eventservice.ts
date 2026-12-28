import type { Quote, Scrip, OptionType, AppProfile } from "../utils/types.js";

const month = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export class EventService extends EventTarget {
    public lastfq?: Quote;
    symbol_map = new Map<string, Scrip>();

    constructor() {
        super();
    }

    init(profile: AppProfile) {

    }

    appEventDispatch(event: CustomEvent) {
        this.dispatchEvent(event);
    }

    eventDispatch(eventName: string, data: any): void {
        if (eventName === 'quote')
            this.emitQuote(data);
        else if (eventName === 'historyv2')
            this.emitHistoryv2(data);
        else if (eventName === 'history')
            this.emitHistory(data);
        else if (eventName === 'order')
            this.emitOrder(data);
        else if (eventName === 'orderbook')
            this.emitOrderbook(data);
        else if (eventName === 'positions')
            this.emitPositions(data);
        else if (eventName === 'expiries')
            this.emitExpiries(data);
        else if (eventName === 'heartbeat')
            this.emitHeartbeat(data);
        else if (eventName === 'isConnected')
            this.emitIsConnected(data);
    }

    private emitOrder(order: any) {
        this.dispatchEvent(new CustomEvent('order', { detail: order }));
    }

    private emitOrderbook(orders: any[]) {
        this.dispatchEvent(new CustomEvent('orderbook', { detail: orders }));
    }

    private emitPositions(positions: any[]) {
        this.dispatchEvent(new CustomEvent('positions', { detail: positions }));
    }

    private emitQuote(q: Quote) {
        if (!q || !q.symbol)
            return;

        this.dispatchEvent(new CustomEvent('quote', { detail: q }));
        /*const s: Scrip = this.getScrip(q.symbol);
        (q as ExQuote).scrip = s;
        this.dispatchEvent(new CustomEvent('quote', { detail: q }));
        if (q.key === "futures" && q.ltp !== this.lastfq?.ltp) {
            this.lastfq = q;
            this.dispatchEvent(new CustomEvent('latency', { detail: Date.now() - (q.ltt) }));
        }*/
    }

    private emitHistoryv2(data: any) {
        this.dispatchEvent(new CustomEvent('historyv2', { detail: data }));
    }

    private emitHistory(data: any) {
        this.dispatchEvent(new CustomEvent('history', { detail: data }));
    }

    private emitExpiries(data: any) {
        this.formatExpiry(data as string[]);
        this.dispatchEvent(new CustomEvent('expiries', { detail: data }));
    }

    private emitHeartbeat(data: any) {
        this.dispatchEvent(new CustomEvent('heartbeat', { detail: data }));
    }

    private emitIsConnected(data: any) {
        this.dispatchEvent(new CustomEvent('isConnected', { detail: data }));
    }

    private formatExpiry(dates: string[]) {
        for (let i = 0; i < dates.length; i++) {
            if (dates[i]?.length === 10)
                dates[i] = dates![i]!.slice(8, 10) + month[Number(dates![i]!.slice(5, 7)) - 1] + dates![i]!.slice(2, 4);
        }
        return dates;
    }

    getScrip(symbol: string): Scrip {
        let s = this.symbol_map.get(symbol) as Scrip | undefined;
        if (s === undefined) {
            const idx = symbol?.search(/[0-9]/);
            s = {
                stockCode: idx === -1 ? symbol : symbol?.slice(0, idx),
                right: symbol?.slice(-2) as OptionType,
                expiry: symbol?.slice(idx, idx + 7),
                strike: symbol?.slice(idx + 7, -2),
            };
            s.name = s.expiry.slice(0, 3) + ' ' + s.strike + s.right.slice(0, 1);
            this.symbol_map.set(symbol, s);
        }
        return s as Scrip;
    }
}