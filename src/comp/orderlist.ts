import { UIApp } from "../app/ui.js";
import { EventService } from "../services/eventservice.js";
import { RowFactory } from "../utils/factory.js";
import { ORDERSTATE, ACTION, type Order, type EventMessage } from "../utils/types.js";
import { HTMLContainer } from "../comp/html/container.js";
import type { UIComponent } from "../utils/interfaces.js";
import { tg_1_tabs, tg_3_id, tg_3_tabs } from '../utils/constants.js';
import { TradeButtons } from "../custom/tradebuttons.js";

export class OrderList implements UIComponent {
    name: string;
    container: HTMLContainer;
    parent: UIApp;
    //orders: Order[] = [];
    ordersMap: Map<string, Order> = new Map();
    row_listener: Function = this.handleRowBtnClick;

    constructor(name: string, id: string, parent: UIApp) {
        this.container = HTMLContainer.getInstance(id);
        this.name = name;
        this.parent = parent;
    }

    init() {
        const table = document.createElement('table');
        table.appendChild(this.header());
        const tbody = document.createElement("tbody");
        table.appendChild(tbody);

        this.container.self.appendChild(table);
        this.setupListenersEx();
    }

    handleContainerEvent(message: EventMessage): void {

    }

    private header() {
        const thead = document.createElement("thead");
        const header_row = document.createElement("tr");
        const heading = document.createElement('th');
        heading.classList.add('order-list-button-bar');
        heading.colSpan = 9;
        header_row.appendChild(heading);

        //header_row.classList.add('order-list-header-row');
        thead.appendChild(header_row);
        return thead;
    }

    private selector(symbols: string[]) {
        const button_bar = this.container.self.querySelector('.order-list-button-bar') as HTMLDivElement;
        button_bar!.innerHTML = '';

        const reset_btn = document.createElement('button');
        reset_btn.innerText = 'Reset';
        reset_btn.classList.add('barely-raised-btn');
        button_bar!.appendChild(reset_btn);

        for (const s of symbols) {
            const btn = document.createElement('button');
            btn.title = s;
            btn.innerText = this.parent.eventer!.getScrip(s).name ?? '';
            btn.classList.add('barely-raised-btn');
            button_bar!.appendChild(btn);
        }

        this.setupListener(button_bar);
    }

    private setupListener(button_bar: HTMLDivElement) {
        const btns = button_bar!.querySelectorAll('button');
        for (const btn of btns) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const clicked = e.target as HTMLElement;
                if (clicked.innerText === "Reset")
                    this.orderRows();
                else
                    this.orderRows(clicked.title);
            }, true);
        }
    }

    private setupListenersEx() {
        this.parent.eventer!.addEventListener('order', (e: Event) => {
            const order = (e as CustomEvent<Order>).detail;
            this.ordersMap.set(order.sub!.orderid!, order);
        });

        this.parent.eventer!.addEventListener('orderbook', (e: Event) => {
            const orders = (e as CustomEvent).detail as Order[];
            this.listOrdersAll(orders);
        });

        this.parent.eventer?.addEventListener(`${tg_3_id}-tab-change`, (e: Event) => {
            const message = (e as CustomEvent).detail;
            if (message.recipient === this.name)
                this.orderRows();
        });
    }
    /*
        filterOrders(scrip: string) {
            if (scrip === undefined || scrip === '')
                return;
    
            const rows = this.container.self.querySelector('tbody')?.querySelectorAll('tr') as NodeListOf<HTMLTableRowElement>;
            if (this.orders.length !== rows.length)
                this.orderRows();
    
            let tqs = {} as { scrip: string, tqty: number = 0 };
            rows?.forEach((row: HTMLTableRowElement) => {
                const display = ((row.cells[0] as HTMLTableCellElement).textContent === scrip) ? 'flex' : 'none';
                row.style.display = display;
    
                if (!row.style.display === 'flex') {
                    const qty: number = row.cells[7]?.textContent === 'C' ? Number(row.cells[3]?.textContent) : 0;
                    tqty += qty * (row.cells[2]?.textContent === ACTION.BUY ? 1 : -1);
                    row.cells[5]!.textContent = String(tqty);
                }
            });
        }
    */

    private listOrdersAll(orders: Order[]) {
        //this.orders = orders;
        this.ordersMap.clear();

        let symbols = [] as string[];
        for (const order of orders) {
            this.ordersMap.set(order.sub!.orderid!, order);
            symbols.push(order.symbol);
        }
        symbols = [...new Set(symbols)];
        if (symbols.length > 1)
            this.selector(symbols);

        this.orderRows();
    }

    private orderRows(symbol?: string) {
        const tbody = this.container.self.querySelector('tbody') as HTMLTableSectionElement;
        tbody.innerHTML = '';

        const tqty = {} as { [key: string]: number };

        for (const [orderid, order] of this.ordersMap.entries()) {
            if (symbol && symbol !== order.symbol)
                continue;

            tqty[order.symbol] = (tqty[order.symbol] ?? 0) + (order.exec?.filled_q ?? 0) * (order.action === ACTION.BUY ? 1 : -1);
            this.appendRow(order, tqty[order.symbol]);
        }
    }

    private appendRow(order: Order, tqty: number = 0) {
        const new_row = this.createRow(order.symbol);

        new_row.title = order.sub!.orderid!;

        const cells = Array.from(new_row.children) as HTMLTableCellElement[];
        cells[0]!.textContent = this.parent.eventer!.getScrip(order.symbol).name ?? '';

        //if (order.state === ORDERSTATE.OPENED)
        //    this.cancelDialog(cells[8] as HTMLTableCellElement);
        cells[1]?.classList.add('hover-cell');
        const tradeButtons = new TradeButtons();
        tradeButtons.setAttribute('symbol', order.symbol);
        tradeButtons.setAttribute('parentid', this.container.self.id);
        cells[1]?.appendChild(tradeButtons);

        const time = order.exec?.exec_t ?? order.sub?.submit_t ?? '-';
        cells[2]!.textContent = (time) ? new Date(time).toLocaleTimeString() : '-';
        cells[3]!.textContent = order.action;
        cells[4]!.textContent = String(order.exec?.filled_q ?? 0); // + '/' + order.quantity;
        cells[5]!.textContent = order.ordertype.slice(0, 2).toUpperCase();
        cells[6]!.textContent = order.state === ORDERSTATE.COMPLETED ? String(tqty) : String(order.quantity);
        cells[7]!.textContent = String((order.state === ORDERSTATE.COMPLETED ? order.exec?.pricedAt :
            order.state === ORDERSTATE.OPENED ? order.sub?.lmt_price : order.state === ORDERSTATE.AWAITED ?
                order.sub?.trg_price : order.sub?.lmt_price ?? '-'));
        cells[8]!.textContent = order.state.slice(0, 2).toUpperCase();

        this.container.self.querySelector('tbody')!.append(new_row);
    }

    private createRow(symbol: string) {
        return RowFactory.build('orderdisplay', symbol, this.handleRowBtnClick) as HTMLTableRowElement;
    }

    private handleRowBtnClick(clicked: HTMLElement, parent: HTMLTableRowElement, symbol: string) {
        if (clicked.id === 'row_attn_btn') {

        }
        else if (clicked.id === 'row_modify_btn') {

        }
        else if (clicked.id === 'row_cancel_btn')
            this.parent.cancelOrder(parent.title);
        else if (clicked.id === 'row_chart_btn') {
            this.parent.eventer!.dispatchEvent(new CustomEvent('options-chart', {
                detail: { recipient: tg_1_tabs[1] as string, key: clicked.id, value: symbol }
            }));
        }
    }
}

/*
    private cancelDialog(cell: HTMLTableCellElement): void {
        cell.style.position = 'relative';
        const label = document.createElement('label') as HTMLLabelElement;
        label.id = 'orderlist-check-cancel';
        label.innerText = 'X';
        label.classList.add('clickable');
        cell.appendChild(label);
 
        const panel = document.createElement('div');
        panel.classList.add('floating-pane');
 
        const confirm_cancel_btn = document.createElement('button') as HTMLButtonElement;
        confirm_cancel_btn.innerText = 'Confirm';
        confirm_cancel_btn.id = 'orderlist-confirm-cancel';
        panel.appendChild(confirm_cancel_btn);
 
        const drop_cancel_btn = document.createElement('button') as HTMLButtonElement;
        drop_cancel_btn.innerText = 'Cancel';
        drop_cancel_btn.id = 'orderlist-drop-cancel';
        panel.appendChild(drop_cancel_btn);
 
        cell.appendChild(panel);
    }
 
    private handleRowClick(clicked: HTMLElement, parent: HTMLTableRowElement) {
        if (clicked?.id === 'orderlist-check-cancel')
            (parent.querySelector('div') as HTMLDivElement).style.display = 'flex';
        else if (clicked?.id === 'orderlist-confirm-cancel')
            this.parent.cancelOrder(parent.title)
        else if (clicked?.id === 'orderlist-drop-cancel')
            (parent.querySelector('div') as HTMLDivElement).style.display = 'none';
    }
    */