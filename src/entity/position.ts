import type { HTMLContainer } from "../comp/html/container.js";
import { UIApp } from "../app/ui.js";
import { RowFactory } from "../utils/factory.js";
import { tg_3_id, tg_3_tabs } from "../utils/constants.js";
import { ORDERSTATE, ORDERTYPE, ACTION } from '../utils/types.js';
import type { BookedPosition, OpenPosition, Order, Quote, TOrder } from "../utils/types.js";

const decimal2 = ['realized_pl', 'avg_price', 'ltp', 'unrealized_pl', 'total_pl'];

export class Position {
    symbol: string;
    parent: UIApp;
    container: HTMLContainer;
    row: HTMLTableRowElement;
    orders: Map<string, Order> = new Map<string, Order>();

    booked: BookedPosition = { buyv: 0, sellv: 0, quantity: 0 };
    open: OpenPosition = { quantity: 0, pnl: 0, avgprice: 0 };

    row_fields = {
        scrip: 1, booked_qty: 3, realized_pl: 4, avg_price: 5,
        ltp: 6, open_qty: 7, unrealized_pl: 8, total_pl: 9
    } as { [key: string]: number };

    constructor(symbol: string, container: HTMLContainer, parent: UIApp) {
        this.row = RowFactory.create(RowFactory.templates.position) as HTMLTableRowElement;
        this.symbol = symbol;
        this.container = container;
        this.parent = parent;
        this.init();
    }

    init() {
        this.row.title = this.symbol;
        this.value('scrip', this.parent.eventer!.getScrip(this.symbol).name);
        this.container.self.querySelector('tbody')!.append(this.row);
        this.setupListeners();
    }

    private setupListeners() {
        this.row!.addEventListener('change', (e) => {
            e.stopPropagation();
            if ((e.target as HTMLInputElement).id === 'pos-exit-cb') {
                const checkboxes = this.container.self.querySelectorAll('#pos-exit-cb');
                const checkedIdx = Array.from(checkboxes)
                    .map((cb, i) => (cb as HTMLInputElement).checked ? i : null)
                    .filter(val => val !== null);

                (document.getElementById('pos-exit-btn') as HTMLButtonElement).disabled = checkedIdx.length === 0;
                (document.getElementById('exit-all-cb') as HTMLInputElement).checked = checkedIdx.length === checkboxes.length;
            }
        }, true);

        this.row!.addEventListener('click', (e) => {
            e.stopPropagation();
            if ((e.target as HTMLButtonElement).id === 'order-display-btn')
                this.parent.eventer?.dispatchEvent(new CustomEvent('tg-tab-change', { detail: { tg: tg_3_id, key: tg_3_tabs[1], value: this.symbol } }));
            else if ((e.target as HTMLButtonElement).id === 'div_trans_btn')
                this.createOrder(e.target as HTMLButtonElement, this.row!);
        }, true);
    }

    private createOrder(clicked: HTMLElement, parent: HTMLTableRowElement) {
        const order: TOrder = {
            symbol: parent.title,
            action: clicked.innerText as ACTION,
            quantity: 1,
            ordertype: ORDERTYPE.MARKET,
            state: ORDERSTATE.NEW
        };
        this.parent.eventer?.dispatchEvent(new CustomEvent('neworders', { detail: [order] }));
    }

    value(p: string, v: number | string | undefined = undefined): string | undefined {
        const idx = (this.row_fields as any)[p];

        const cell = this.row!.cells[idx] as HTMLElement;
        if (v != undefined)
            cell.textContent = (decimal2.includes(p) ? Number(v).toFixed(2) : String(v));

        return String(cell.textContent);
    }

    handleOrder(order: Order) {
        this.orders.set(order.sub!.orderid!, order);
        if (order.state === ORDERSTATE.OPENED || order.state === ORDERSTATE.AWAITED)
            this.openOrder('create');
        else
            this.executedOrder(order);

        (this.row?.querySelector('#pos-exit-cb') as HTMLInputElement).disabled = this.open.quantity === 0;
    }

    private openOrder(action: 'create' | 'close') {
        const opencount = Array.from(this.orders.values()).filter((o) => o.state === ORDERSTATE.OPENED
            || o.state === ORDERSTATE.AWAITED).length;
        const label = this.row!.querySelector('#order-display-btn') as HTMLButtonElement;
        label!.innerText = (opencount === 0 ? 'N' : String(opencount));
        label!.style.backgroundColor = (opencount === 0 ? 'white' : 'skyblue');
    }

    private executedOrder(order: Order) {
        this.openOrder('close');
        this.value('ltp', order.exec!.pricedAt!);
        this.calculatePLv1(Number(order.exec!.pricedAt!));

        /*
        this.value('booked_qty', this.booked.quantity);
        this.value('realized_pl', this.booked.sellv - this.booked.buyv);
        this.value('avg_price', this.open.avgprice ?? order.exec!.pricedAt!);
        this.value('open_qty', this.open.quantity);
        this.value('unrealized_pl', (Number(this.value('avg_price')!) - order.exec!.pricedAt!) * this.open.quantity);
        this.value('total_pl', Number(this.value('unrealized_pl')) + Number(this.value('realized_pl')));
        
        (this.row!.querySelector('#pos-exit-cb') as HTMLInputElement).disabled = this.open.quantity === 0;
        */
    }

    private calculatePL() {
        let buyv = 0; let sellv = 0;
        let buyq = 0; let sellq = 0;

        const completed = Array.from(this.orders.values()).filter((o) => {
            return o.state === ORDERSTATE.COMPLETED;
        });

        for (const order of completed) {
            if (order.action === ACTION.BUY) {
                buyq += order.exec!.filled_q!;
                buyv += order.exec!.filled_q! * order.exec!.pricedAt!;
            } else {
                sellq += order.exec!.filled_q!;
                sellv += order.exec!.filled_q! * order.exec!.pricedAt!;
            }

            const squared: boolean = (sellq === buyq);
            this.booked.quantity = Math.min(sellq, buyq);
            this.open.quantity = buyq - sellq;

            if (squared) {
                this.booked.buyv = buyv;
                this.booked.sellv = sellv;

                this.open.pnl = 0;
                this.open.avgprice = 0;
            }
            this.open.avgprice = this.open.quantity > 0 ? buyv / buyq : sellv / sellq;
            this.open.pnl = this.open.quantity * (this.open.avgprice - order.exec!.pricedAt!);
        }
    }

    private calculatePLv1(ltp: number) {
        const completed = Array.from(this.orders.values()).filter((o) => {
            return o.state === ORDERSTATE.COMPLETED;
        });

        let netq = 0; let netv = 0; let tqty = 0; let realized_pl = 0;
        for (const order of completed) {
            const price = Number(order.exec!.pricedAt!);
            const qty = Number(order.exec!.filled_q!);
            tqty += qty;
            netq = netq + ((order.action === ACTION.BUY) ? qty : qty * -1);
            netv = netv + ((order.action === ACTION.SELL) ? qty * price : qty * price * -1); //netv = (+ve)sell - (-ve)buy

            if (netq !== 0) {
                this.open.quantity = netq;
                this.open.avgprice = Math.abs(netv / netq);
                this.open.pnl = (ltp - this.open.avgprice) * this.open.quantity;
            } else {
                this.booked.quantity = tqty / 2;
                this.open.quantity = 0;
                realized_pl = realized_pl + netv;
                netq = 0;
                netv = 0;
                this.open.pnl = 0;
                this.open.avgprice = 0;
            }
        }
        this.value('booked_qty', this.booked.quantity);
        this.value('realized_pl', realized_pl);
        this.value('avg_price', this.open.avgprice);
        this.value('open_qty', this.open.quantity);
        this.value('unrealized_pl', this.open.pnl);
        this.value('total_pl', this.open.pnl + realized_pl);
    }

    onQuote(q: Quote) {
        this.value('ltp', q.ltp);
        this.value('unrealized_pl', (Number(this.value('ltp')!) - Number(this.value('avg_price')!)) * this.open.quantity);
        this.value('total_pl', (Number(this.value('unrealized_pl')) + Number(this.value('realized_pl'))));
    }
    /*
    private calculatePLv2() {
        this.value('realized_pl', 0);
        this.value('avg_price', 0);
        this.value('open_qty', 0);
        this.value('unrealized_pl', 0);
        this.value('total_pl', 0);

        const completed = Array.from(this.orders.values()).filter((o) => {
            return o.state === ORDERSTATE.COMPLETED;
        });

        let netq = 0; let netv = 0; let count = 0;
        for (const order of completed) {
            const price = Number(order.exec!.pricedAt!);
            const qty = Number(order.exec!.filled_q!);
            netq = netq + ((order.action === ACTION.BUY) ? qty : qty * -1);
            netv = netv + ((order.action === ACTION.SELL) ? qty * price : qty * price * -1); //netv = (+ve)sell - (-ve)buy
            count++;
            if (netq === 0) {
                this.value('realized_pl', Number(this.value('realized_pl') ?? 0) + netv);
                this.value('avg_price', 0);
                this.value('open_qty', 0);
                //this.value('unrealized_pl', 0);
                count = 0;
                netv = 0;
            }
            else {
                this.value('open_qty', netq);
                const avgprice = (Number(this.value('avg_price') ?? 0) + Number(order.exec!.pricedAt!)) / count;
                this.value('avg_price', avgprice);
                this.value('unrealized_pl', netv - (Math.abs(netq) * Number(this.value('ltp'))));
            }
            this.value('total_pl', (Number(this.value('unrealized_pl')) + Number(this.value('realized_pl'))));
        }
    }
    */
}