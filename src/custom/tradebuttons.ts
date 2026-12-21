export class TradeButtons extends HTMLElement {
    constructor() {
        super();
    }

    connectedCallback() {
        const symbol = this.getAttribute('symbol') || '';
        const parentId = this.getAttribute('parentid') || '';
        const isOrderList = parentId.toLowerCase().includes('orderbook');

        let div = document.createElement('div') as HTMLDivElement;
        div.className = 'hover-content';

        const btn1 = document.createElement('button') as HTMLButtonElement;
        btn1.id = isOrderList ? "row_modify_btn" : "div_trans_btn";
        btn1.className = isOrderList ? 'smallbutton order' : 'smallbutton buy';
        btn1.textContent = isOrderList ? 'M' : 'B';
        div.appendChild(btn1);

        const btn2 = document.createElement('button') as HTMLButtonElement;
        btn2.id = "row_attn_btn";
        btn2.className = 'smallbutton order';
        btn2.textContent = '!';
        div.appendChild(btn2);

        const btn3 = document.createElement('button') as HTMLButtonElement;
        btn3.id = "row_chart_btn";
        btn3.className = 'smallbutton order';
        btn3.textContent = '~';
        div.appendChild(btn3);

        const btn4 = document.createElement('button') as HTMLButtonElement;
        btn4.id = isOrderList ? "row_cancel_btn" : "div_trans_btn";
        btn4.className = isOrderList ? 'smallbutton order' : 'smallbutton sell';
        btn4.textContent = isOrderList ? 'C' : 'S';
        div.appendChild(btn4);

        this.appendChild(div);
    }
}