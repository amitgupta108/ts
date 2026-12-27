import { UIApp } from '../app/ui.js';
import { TopContainer } from "../comp/html/container.js";
import { RowFactory } from '../utils/factory.js';
import { GreeksCalculator } from '../services/greeks.js';
import { STRIKE_SIZE, tg_1_tabs } from '../utils/constants.js';
import { ORDERSTATE, ORDERTYPE } from '../utils/types.js';
import type { TOrder, Quote, ACTION } from '../utils/types.js';

export class TCOptionChains {
    name: string;
    container: HTMLDivElement;
    expiries: string[] = [];
    activeExpiry: string = '';
    atm: number = 0;
    row_map: Map<string, HTMLTableRowElement> = new Map();
    range: number = 9;
    parent: UIApp;
    interval: number;
    decorations = new Map();
    greeksCalc?: GreeksCalculator;

    constructor(name: string, id: string, parent: UIApp) {
        this.name = name;
        this.parent = parent;
        this.container = TopContainer.getInstance(id);
        this.interval = STRIKE_SIZE[this.parent.getProfileProperty('stockCode') as keyof typeof STRIKE_SIZE];
    }

    init() {
        this.parent.getExpiries();
        const header = document.createElement('div');
        header.id = `${this.container.id}_header`;
        header.classList.add('oc-header');
        this.container.append(header);
        this.header([]);

        const contentpane = document.createElement('div');
        contentpane.id = `${this.container.id}_contentpane`;
        contentpane.style.display = 'flex';
        contentpane.style.flexDirection = 'row';

        const h_call_tbl = document.createElement('table');
        h_call_tbl.classList.add('oc-table');

        const h_put_tbl = document.createElement('table');
        h_put_tbl.classList.add('oc-table');

        for (var i = 0; i <= this.range; i++) {
            h_call_tbl.append(this.createRow('CE'));
            h_put_tbl.append(this.createRow('PE'));
        }
        contentpane.append(h_call_tbl, h_put_tbl);
        this.container.append(contentpane);

        this.greeksCalc = new GreeksCalculator(this.parent.eventer!, this.parent.getSymbolsByNames!(['FUT'])![0]!);
        this.setupListenersEx();
    }

    header(expiries: string[]) {
        if (expiries && expiries.length > 0) {
            this.expiries = expiries;
            const header = document.getElementById(`${this.container.id}_header`)!;
            header.innerHTML = '';

            for (const expiry of this.expiries) {
                const btn = document.createElement('button');
                btn.innerText = expiry;
                btn.id = expiry + '-btn';
                btn.classList.add('barely-raised-btn');
                btn.addEventListener('click', (e: Event) => {
                    e.stopPropagation();
                    this.handleExpirySelect(e);
                });
                header.appendChild(btn);
            }
        }
    }

    decorate(symbol: string, decoration: { key: string, value: any; }) {
        const row = this.row_map.get(symbol);
        if (row !== undefined) {
            if (decoration.key === 'highlight')
                this.highlightRow(symbol, row, decoration.value);
            else if (decoration.key === 'positionsize')
                this.showOpenPosition(symbol, row, decoration.value);
        }
    }

    private createRow(type: string) {
        const tr = RowFactory.create(RowFactory.templates.optionchain) as HTMLTableRowElement;
        tr.classList.add(type === 'CE' ? 'tr-straight' : 'tr-reverse');
        tr.addEventListener('click', (e: Event) => {
            e.stopPropagation();
            this.handleRowEvent(e);
        }, true);
        return tr;
    }

    private setupListenersEx() {
        const fSymbol = this.parent.getSymbolsByNames(['FUT'])[0];
        this.parent.eventer?.addEventListener('expiries', (event: any) => {
            this.expiries = event.detail;
            this.header(this.expiries);
        });

        this.parent.eventer?.addEventListener('quote', (event: any) => {
            var q = event.detail as Quote;
            if (this.row_map.has(q.symbol))
                this.onQuote(q);
            else if (q.symbol === fSymbol)
                this.onUQuote(q);
        });

        this.parent.eventer?.addEventListener('historyv2', (event: any) => {
            if (event.detail.symbol! === fSymbol) {
                const qA = event.detail.qA!;
                if (qA?.length > 0)
                    this.onUQuote({ symbol: fSymbol || '', ltp: qA.at(-1)![4], ltt: qA.at(-1)![0], key: 'FUT', exchange: '' });
            }
        });
    }

    private handleExpirySelect(e: Event) {
        const btn = e.target as HTMLButtonElement;
        this.activeExpiry = btn.innerText;
        btn.classList.add('barely-raised-btn:active');

        this.container.querySelector('.barely-raised-btn:active')?.classList.remove('barely-raised-btn:active');
        this.reload();
    }

    private handleRowEvent(e: Event) {
        const clicked = e.target as HTMLElement;
        const parent = e.currentTarget as HTMLTableRowElement;
        if (clicked.id === 'div_trans_btn')
            this.createOrder(clicked, parent);
        else if (clicked.id === 'row_attn_btn')
            this.highlightRow(parent.title, parent, 'toggle');
        else if (clicked.id === 'row_chart_btn') {
            const rows = this.container.querySelectorAll('.row-highlight') as unknown as NodeListOf<HTMLTableRowElement>;
            if (rows.length !== 0) {
                const symbols = Array.from(rows).map((r: HTMLTableRowElement) => r.title) as string[];
                symbols.push('ST');
                this.parent.eventer!.dispatchEvent(new CustomEvent('options-chart', { detail: { recipient: tg_1_tabs[1] as string, key: clicked.id, value: symbols } }));
            }
        }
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

    private onUQuote(q: Quote) {
        if (Math.abs(q.ltp - this.atm) > this.interval) {
            this.atm = Math.round(q.ltp / this.interval) * this.interval;
            this.reload();
        }
    }

    private reload() {
        this.clearRows();
        this.strikes();
    }

    private clearRows() {
        this.row_map.values().forEach((row) => {
            this.setRowContent(row, '', '');
        });
        this.row_map.clear();
    }

    private strikes() {
        ['CE', 'PE'].forEach((type) => {
            for (var i = 0; i <= this.range; i++) {
                const strike = type === 'CE' ? this.atm + i * this.interval :
                    this.atm - (this.range - i) * this.interval;
                const symbol = this.parent.getProfileProperty('stockCode') + this.activeExpiry + strike + type;

                const [call_tbl, put_tbl] = this.container.querySelectorAll('table');
                const rows = type === 'CE' ? call_tbl!.rows : put_tbl!.rows;
                const row = rows[i] as HTMLTableRowElement;
                this.row_map.set(symbol, row);

                (row.cells[2]!.childNodes[3]! as HTMLElement).textContent = String(strike);
                row.title = symbol;
            }
        });
    }

    private onQuote(q: Quote): void {
        const row = this.row_map.get(q.symbol) as HTMLTableRowElement;

        if (row !== undefined) {
            this.setRowContent(row, q.ltp.toFixed(2), this.greeksCalc!.addIVNDelta(q).toFixed(2));
        }
    }

    private setRowContent(row: HTMLTableRowElement, col0: string, col1: string) {
        (row.cells[1] as HTMLTableCellElement).textContent = col0;
        (row.cells[0] as HTMLTableCellElement).textContent = col1;
    }

    private highlightRow(symbol: string, row: HTMLTableRowElement, action: string) {
        if (action === 'toggle') {
            row.classList.remove('row-highlight');
            if (this.decorations.get(`${symbol}_highlight`) === undefined)
                action = 'add';
            else
                action = 'remove';
        }

        if (action === 'add') {
            row.classList.add('row-highlight');
            this.decorations.set(`${symbol}_highlight`, action);
        }
        else if (action === 'remove') {
            row.classList.remove('row-highlight');
            this.decorations.delete(`${symbol}_highlight`);
        }
    }

    private showOpenPosition(symbol: string, row: HTMLTableRowElement, psize: number) {
        if (psize === 0) {
            (row.cells[2]!.childNodes[1] as HTMLElement).textContent = '';
            row.classList.remove('buy', 'sell');
            this.decorations.delete(`${symbol}_positionsize`);
        }
        else {
            (row.cells[2]!.childNodes[1] as HTMLElement).textContent = String(psize);
            (row.cells[2]!.childNodes[1] as HTMLElement).classList.add(psize > 0 ? 'buy' : 'sell');
            this.decorations.set(`${symbol}_positionsize`, psize);
        }
    }

    markPosition(symbol: string, psize: number) {
        const row = this.row_map.get(symbol);

        if (row) {
            const cell = row.cells[2] as HTMLTableCellElement;
            if (psize === 0) {
                (cell.childNodes[1] as HTMLElement).textContent = '';
                row.classList.remove('buy', 'sell');
            }
            else {
                (cell.childNodes[1] as HTMLElement).textContent = psize.toFixed(0);
                row.classList.add(psize > 0 ? 'buy' : 'sell');
            }
        }
    }

    getHighlightedRowSymbols(): string[] {
        return Array.from(this.container.querySelectorAll('tr.row-highlight')).map((r) => {
            return (r as HTMLTableRowElement).title as string;
        });
    }
}