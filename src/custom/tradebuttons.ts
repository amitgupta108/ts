export class TradeButtons extends HTMLElement {
    constructor() {
        super();
    }

    connectedCallback() {
        const symbol = this.getAttribute('symbol') || '';
        const parentId = this.getAttribute('parentId') || '';

        let div = document.createElement('div') as HTMLDivElement;
        div.className = 'hover-content';

        const btn1 = document.createElement('button') as HTMLButtonElement;
        btn1.id = "div_trans_btn";
        btn1.className = 'smallbutton buy';
        btn1.textContent = 'B';
        div.appendChild(btn1);

        const btn2 = document.createElement('button') as HTMLButtonElement;
        btn2.id = "row_attn_btn";
        btn2.className = 'smallbutton order';
        btn2.textContent = '!';
        div.appendChild(btn2);

        const btn3 = document.createElement('button') as HTMLButtonElement;
        btn3.id = "row_chart_btn";
        btn3.className = 'smallbutton order';
        btn3.textContent = 'C';
        div.appendChild(btn3);

        const btn4 = document.createElement('button') as HTMLButtonElement;
        btn4.id = "div_trans_btn";
        btn4.className = 'smallbutton sell';
        btn4.textContent = 'S';
        div.appendChild(btn4);

        this.appendChild(div);
    }
}