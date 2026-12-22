import type { UIApp } from "../app/ui.js";
import { RowFactory } from "../utils/factory.js";
import { FloaterDefault, LOT_SIZE, order_template } from "../utils/constants.js";
import { Floater } from "./html/floater.js";
import { ACTION, ORDERTYPE, type Order, type Quote } from "../utils/types.js";
import { STRATEGYNAMES, STRATEGYSTATES, STRATEGYTYPES } from "../utils/algotypes.js";

export class OrderWindow extends Floater {
    parent: UIApp;
    private inprocess_orders?: Order[];
    private err_validate: boolean = false;
    private sticky = false;

    constructor(id: string, parent: UIApp, sticky: boolean = false) {
        super(id, FloaterDefault);
        this.parent = parent;
        this.sticky = sticky;
    }

    init() {
        super.init();
        this.head.appendChild(this.addToggle());

        const table = document.createElement("table");
        table.id = 'order-window-table';
        const tbody = document.createElement("tbody");
        tbody.id = 'order-window-tbody';

        table.appendChild(tbody);
        table.appendChild(this.footer());
        this.self.appendChild(table);

        this.setupListners();
        this.setupListenersEx();
    }

    private footer() {
        const tfoot = document.createElement("tfoot");
        tfoot.classList.add('ow-action-panel')

        const btn_cancel = document.createElement('button');
        btn_cancel.textContent = "Cancel";
        btn_cancel.id = "ow-cancel-btn";

        const btn_validate = document.createElement('button');
        btn_validate.textContent = "Validate";
        btn_validate.id = "ow-validate-btn";

        const btn_submit = document.createElement('button');
        btn_submit.textContent = "Submit";
        btn_submit.id = "ow-submit-btn";
        btn_submit.disabled = true;

        tfoot.appendChild(btn_cancel);
        tfoot.appendChild(btn_validate);
        tfoot.appendChild(btn_submit);
        return tfoot;
    }

    private setupListners() {
        (this.self.querySelector('#ow-submit-btn') as HTMLButtonElement).addEventListener('click', (e) => {
            e.stopPropagation();
            this.submitOrder(e);
        });

        (this.self.querySelector('#ow-validate-btn') as HTMLButtonElement).addEventListener('click', (e) => {
            e.stopPropagation();
            this.validateOrder(e);
        });

        (this.self.querySelector('#ow-cancel-btn') as HTMLButtonElement).addEventListener('click', (e) => {
            e.stopPropagation();
            this.hide();
        });
    }

    private setupListenersEx() {
        this.parent.eventer!.addEventListener("quote", (e: Event) => {
            if (this.self.checkVisibility() === false)
                return;

            const q = (e as CustomEvent).detail as Quote;
            this.handleQuote(q);
        });

        this.parent.eventer?.addEventListener('neworders', (e: Event) => {
            const orders = (e as CustomEvent).detail as Order[];
            this.handleNewOrders(orders);
        });
    }

    private handleNewOrders(orders: Order[]) {
        if (orders.length > 1 && !(this.isBasketOn() || !this.self.checkVisibility())) {
            this.triggerTremble();
            return;
        }
        else if (orders.length > 1 && !this.self.checkVisibility()) {
            this.setBasketMode(true);
        }
        else if (!this.isBasketOn() && this.self.checkVisibility()) {
            const rows = this.getOrderRows();
            if (rows.length >= 1)
                rows[0]!.remove();
        }

        for (const order of orders) {
            const row = this.createRow()
            row.title = order.symbol;
            row.querySelector('#ow-scrip')!.textContent = this.parent.eventer!.getScrip(order.symbol)?.name ?? '';

            const action_btn = row.querySelector('#ow-action-btn') as HTMLButtonElement;
            action_btn.innerText = order.action === ACTION.BUY ? 'B' : 'S';
            action_btn.classList.add(order.action === ACTION.BUY ? 'buy' : 'sell');

            const lot_select = row.querySelector('#ow-lot-select') as HTMLSelectElement;
            lot_select.value = order.quantity.toString();
            lot_select.classList.add(order.action === ACTION.BUY ? 'buy' : 'sell');
            (row.querySelector('#ow-auto-sl-cb') as HTMLInputElement).disabled = order.addnl?.squareoff ?? false;

            this.self.querySelector('tbody')!.prepend(row);
        }
        this.show();
    }

    private triggerTremble() {
        this.self.classList.add('is-trembling');
        setTimeout(() => {
            this.self.classList.remove('is-trembling');
        }, 500);
    }

    private addToggle(): HTMLElement {
        let toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.id = 'ow-toggle';

        let span = document.createElement('span');
        span.classList.add('slider');
        span.classList.add('round');

        const label = document.createElement('label');
        label.classList.add('switch');
        label.append(toggle, span);

        return label;
    }

    private createRow() {
        const row = RowFactory.create(RowFactory.templates.orderwindow) as HTMLTableRowElement;
        row.addEventListener('click', (e) => {
            e.stopPropagation();
            if (e.target !== row)
                this.handleRowClick(e);
        }, true);
        row.addEventListener('change', (e) => {
            e.stopPropagation();
            if (e.target !== row)
                this.handleRowChange(e);
        }, true);
        row.addEventListener('input', (e) => {
            e.stopPropagation();
            if (e.target !== row)
                (this.self.querySelector('#ow-submit-btn') as HTMLButtonElement).disabled = true;
        }, true);
        return row;
    }

    private handleRowClick(e: Event) {
        const clicked = e.target as HTMLElement;
        const parent = e.currentTarget as HTMLTableRowElement;

        if (clicked.id === 'ow-order-type-lb')
            this.changeOrderType(clicked, parent);
        else if (clicked.id === 'ow-action-btn')
            this.flipOrderAction(clicked as HTMLButtonElement, parent);
        else if (clicked.id === 'ow-row-rm-btn')
            parent.remove();
    }

    private handleRowChange(e: Event) {
        const clicked = e.target as HTMLElement;
        const parent = e.currentTarget as HTMLTableRowElement;
    }

    private handleQuote(q: Quote) {
        const rows = this.getOrderRows();
        if (rows.length === 0)
            return;

        rows.forEach((r) => {
            if (q.symbol === r.title) {
                r.querySelector("#ow-price")!.textContent = q.ltp.toFixed(2);

                const lmt_price_tb = r.querySelector('#ow-lmt-price-tb') as HTMLInputElement;
                const price_type_lb = r.querySelector('#ow-order-type-lb') as HTMLElement;
                if (lmt_price_tb.value === '' && price_type_lb.innerText === ORDERTYPE.LIMIT)
                    lmt_price_tb.value = q.ltp.toFixed(2);
            }
        });
    }

    private changeOrderType(clicked: HTMLElement, parent: HTMLTableRowElement) {
        (this.self.querySelector('#ow-submit-btn') as HTMLButtonElement).disabled = true;
        const ordertypes = [ORDERTYPE.MARKET, ORDERTYPE.LIMIT, ORDERTYPE.SLMKT, ORDERTYPE.SLLMT];
        const idx = ordertypes.indexOf(clicked.textContent as ORDERTYPE);
        const nIdx = idx + 1 === ordertypes.length ? 0 : idx + 1;
        clicked.textContent = ordertypes[nIdx] as ORDERTYPE;

        const lmt_price_tb = parent.querySelector('#ow-lmt-price-tb') as HTMLInputElement;
        lmt_price_tb.disabled = clicked.textContent?.includes('MKT');
        if (lmt_price_tb.disabled)
            lmt_price_tb.value = "";

        const trg_price_tb = parent.querySelector('#ow-trg-price-tb') as HTMLInputElement;
        trg_price_tb.disabled = !clicked.textContent?.includes('SL');
        if (trg_price_tb.disabled)
            trg_price_tb.value = "";

        const auto_sl_cb = parent.querySelector('#ow-auto-sl-cb') as HTMLInputElement;
        auto_sl_cb.disabled = clicked.textContent?.includes('SL');
    }

    private flipOrderAction(clicked: HTMLButtonElement, orderRow: HTMLTableRowElement) {
        this.flipCSS(clicked, orderRow.querySelector('select') as HTMLSelectElement);
    }

    private flipCSS(action_btn: HTMLButtonElement, selectbox: HTMLSelectElement) {
        var action = action_btn.innerText;
        action_btn.innerText = action === 'B' ? 'S' : 'B';
        if (action === 'B') {
            action_btn.classList.replace('buy', 'sell');
            selectbox.classList.replace('buy', 'sell');
        }
        else {
            action_btn.classList.replace('sell', 'buy');
            selectbox.classList.replace('sell', 'buy');
        }
    }

    private getOrderRows() {
        return Array.from(this.self.querySelector('tbody')!.rows);
    }

    private getOrderTemplate(symbol: string, action: ACTION): Order {
        const order = structuredClone(order_template) as any
        order.appid = this.parent.getProfileProperty('appid') as string;
        order.stockCode = this.parent.getProfileProperty('stockCode') as string;
        order.symbol = symbol;
        order.action = action;

        return order;
    }
    /*
        createOrder(symbol: string, action: ACTION, quantity = 1) {
            const rows = this.getOrderRows();
            if (rows.length === 1 && !this.isBasketOn())
                rows[0]?.remove();
            else
                rows.find((r) => {
                    return r.title === symbol;
                })?.remove();
    
            this.createOrder(symbol, action);
            this.show();
        }
    
        createOrder(symbol: string, action: ACTION, quantity = 1) {
            const row = this.createRow()
            row.title = symbol;
            row.querySelector('#ow-scrip')!.textContent = this.parent.eventer!.getScrip(symbol)?.name ?? '';
    
            const action_btn = row.querySelector('#ow-action-btn') as HTMLButtonElement;
            action_btn.innerText = action === ACTION.BUY ? 'B' : 'S';
            action_btn.classList.add(action === ACTION.BUY ? 'buy' : 'sell');
    
            const lot_select = row.querySelector('#ow-lot-select') as HTMLSelectElement;
            lot_select.value = quantity.toString();
            lot_select.classList.add(action === ACTION.BUY ? 'buy' : 'sell');
    
            if (!(this.isBasketOn() && this.getOrderRows().length === 1)) {
                row.querySelector('.ow-row-hover')!.remove();
            }
            this.self.querySelector('tbody')!.prepend(row);
        }
    */
    show(): void {
        const rows = this.getOrderRows();
        if (rows.length === 1)
            rows[0]!.querySelector('.ow-row-hover')!.remove();

        this.self.style.display = 'flex';
    }

    hide(): void {
        if (this.sticky)
            return;

        this.self.style.display = 'none';
        this.setBasketMode(false);
        (this.self.querySelector('#ow-submit-btn') as HTMLButtonElement).disabled = true;
        this.self.querySelector('tbody')!.innerHTML = "";
        this.inprocess_orders = [];
        this.err_validate = false;
    }

    private validateOrder(e: Event) {
        const rows = this.getOrderRows();
        this.err_validate = false;

        this.inprocess_orders = rows.map((r) => {
            r.style.border = 'none';
            const symbol = r.title;
            const action_btn = r.querySelector('#ow-action-btn') as HTMLButtonElement;
            const action = action_btn.innerText as ACTION;
            const order = this.getOrderTemplate(symbol, action);

            const selectbox = r.querySelector('#ow-lot-select') as HTMLSelectElement;
            order.quantity = Number(selectbox.value) * (LOT_SIZE[this.parent.getProfileProperty('stockCode') as keyof typeof LOT_SIZE] ?? 0);
            order.ordertype = r.querySelector('#ow-order-type-lb')!.textContent as ORDERTYPE;

            const lmt_price_tb = r.querySelector('#ow-lmt-price-tb') as HTMLInputElement;
            const trg_price_tb = r.querySelector('#ow-trg-price-tb') as HTMLInputElement;
            const cur_price = Number(r.querySelector('#ow-price')!.textContent);

            const autosl = (r.querySelector('#ow-auto-sl-cb') as HTMLInputElement).checked;
            if (autosl) {
                order.s_enabled = true;
                order.strg = {
                    type: STRATEGYTYPES.ORDER,
                    name: STRATEGYNAMES.INSTANTSL,
                    state: STRATEGYSTATES.NEW,
                    instance: `${STRATEGYNAMES.INSTANTSL}_${crypto.randomUUID()}`
                };
            }

            order.sub = {};
            if (lmt_price_tb.disabled === false && !this.isPositiveNumber(lmt_price_tb.value)) {
                lmt_price_tb.style.border = '1px solid red';
                this.err_validate = true;
            }
            else {
                order.sub!.lmt_price = Number(lmt_price_tb.value);
                lmt_price_tb.style.border = 'none';
            }

            if (trg_price_tb.disabled === false && !this.isPositiveNumber(trg_price_tb.value)) {
                trg_price_tb.style.border = '1px solid red';
                this.err_validate = true;
            }
            else {
                order.sub!.trg_price = Number(trg_price_tb.value);
                trg_price_tb.style.border = 'none';
            }
            if (order.sub!.isModify && !order.exec) {
                r.style.border = '1px solid red';
                this.err_validate = true;
            }

            if (this.err_validate === false) {
                if (order.ordertype === ORDERTYPE.LIMIT) {
                    if (order.action === ACTION.BUY && Number(order.sub.lmt_price) >= cur_price)
                        this.err_validate = true;
                    else if (order.action === ACTION.SELL && Number(order.sub!.lmt_price) <= cur_price)
                        this.err_validate = true;
                }

                if (order.ordertype.includes('SL')) {
                    if (order.action === ACTION.BUY && Number(order.sub!.trg_price) <= cur_price)
                        this.err_validate = true;
                    else if (order.action === ACTION.SELL && Number(order.sub!.trg_price) >= cur_price)
                        this.err_validate = true;
                }

                if (order.ordertype === ORDERTYPE.SLLMT) {
                    if (order.action === ACTION.BUY && Number(order.sub!.lmt_price) <= Number(order.sub!.trg_price))
                        this.err_validate = true;
                    else if (order.action === ACTION.SELL && Number(order.sub!.lmt_price) >= Number(order.sub!.trg_price))
                        this.err_validate = true;
                }
            }
            return order;
        });
        (this.self.querySelector('#ow-submit-btn') as HTMLButtonElement).disabled = this.err_validate;
    }

    private submitOrder(e: Event) {
        if (!this.err_validate) {
            this.parent.submitOrders(this.inprocess_orders!);
            this.hide();
        }
    }

    private isBasketOn(): boolean {
        return (this.head.querySelector('#ow-toggle') as HTMLInputElement).checked;
    }

    private setBasketMode(basketOn: boolean) {
        (this.head.querySelector('#ow-toggle') as HTMLInputElement).checked = basketOn;
    }

    private disableToggleCb(flag: boolean) {
        (this.head.querySelector('#ow-toggle') as HTMLInputElement).disabled = flag;
    }

    private isPositiveNumber(value: string | number) {
        if (typeof value === "number") return Number.isFinite(value) && value > 0;
        if (typeof value !== "string" || value.trim() === "") return false;
        return Number.isFinite(Number(value)) && Number(value) > 0;
    }
}