import { UIApp } from '../app/ui.js';
import { HTMLContainer } from './html/container.js';
import type { UIComponent } from '../utils/interfaces.js';
import type { AppProfile, EventMessage } from '../utils/types';

export class NavBar implements UIComponent {
    private parent: UIApp;
    private btns: HTMLButtonElement[] = [];
    private labels: HTMLLabelElement[] = [];
    container: HTMLContainer;

    constructor(id: string, parent: UIApp) {
        this.parent = parent;
        this.container = HTMLContainer.getInstance(id);
        const appHeading = document.createElement('h2');
        appHeading.textContent = "TradezY";
        this.container.self.appendChild(appHeading);
        this.scaffold();
    }

    private scaffold() {
        const btn_set_1_div = document.createElement('div');
        btn_set_1_div.classList.add('bar-btn-set');

        const html_btn_set_1 = this.itemSet(
            [{ key: 'connect', type: 'button', text: 'Connect' },
            { key: 'start', type: 'button', text: 'Start' }]
        );
        btn_set_1_div.append(...html_btn_set_1);
        this.container!.self.appendChild(btn_set_1_div);
        /*
        const btn_set_2_div = document.createElement('div');
        btn_set_2_div.classList.add('bar-btn-set');

        const html_btn_set_2 = this.itemSet(
            [{ key: 'golive', type: 'button', text: 'Go Live' },
            { key: 'disconnect', type: 'button', text: 'Disconnect' }]
        );
        btn_set_2_div.append(...html_btn_set_2);
        this.container!.self.appendChild(btn_set_2_div);
        */
        const ticker = document.createElement('div');
        ticker.classList.add('ticker');
        ticker.append(...this.itemSet([
            { key: 'stock', type: 'label', text: '' },
            { key: 'mode', type: 'label', text: '' },
            { key: 'date', type: 'label', text: '' },
            { key: 'time', type: 'label', text: '' },
            { key: 'futures', type: 'label', text: 'Futures' },
            { key: 'spot', type: 'label', text: 'Spot' },
            { key: 'latency', type: 'label', text: 'Latency' },
            { key: 'sconnect', type: 'label', text: '@' }
        ]));
        this.container!.self.appendChild(ticker);

        const exit_btn = document.createElement('button');
        exit_btn.id = 'navbar-exit-btn';
        exit_btn.classList.add('bar-btn');
        exit_btn.innerText = 'Exit';
        exit_btn.addEventListener('click', (e) => this.onClick(e, exit_btn));
        this.container!.self.appendChild(exit_btn);

        this.btns = Array.from(this.container!.self.getElementsByTagName('button'));
        this.labels = Array.from(ticker.getElementsByTagName('label'));
    }

    private itemSet(controls: { key: string, type: string, text: string }[]): HTMLElement[] {
        const item_set: Array<HTMLElement> = [];

        for (const control of controls) {
            const item = document.createElement(control.type);
            if (control.type === 'label') {
                item.id = `navbar-${control.key}-key-lbl`;
                item.classList.add('navbar-lbl');
                item.innerText = control.text + ': ';
                if (control.text !== '')
                    item_set.push(item);

                const value = document.createElement('label');
                value.id = `navbar-${control.key}-lbl`;
                value.classList.add('navbar-lbl');
                value.innerText = '';
                value.style.width = '90px'
                if (control.text !== '@')
                    item_set.push(value);
            } else {
                item.innerText = control.text;
                item.id = `navbar-${control.key}-btn`;
                item.classList.add('bar-btn');
                item.addEventListener('click', (e) => this.onClick(e, item as HTMLButtonElement));
                item_set.push(item);
            }
        }
        return item_set;
    }

    init(profile: AppProfile) {
        this.labels.find(x => x.id === 'navbar-stock-lbl')!.textContent = profile.stockCode;
        this.labels.find(x => x.id === 'navbar-date-lbl')!.textContent = new Date(profile.startTime * 1000).toLocaleDateString()

        const label = this.labels.find(x => x.id === 'navbar-mode-lbl')!;
        if (profile.mode === 'HISTORY') {
            label.innerText = "HISTORY"
            label.style.color = "#50a2e6ff";
        }
        else if (profile.mode.includes('TS')) {
            label.innerText = "SIM"
            label.style.color = "#538a47ff"
        }
        else {
            label.innerText = 'LIVE';
        }
        this.setupListenersEx();
    }

    handleContainerEvent(message: EventMessage): void {

    }

    private setupListenersEx() {
        this.parent.eventer!.addEventListener('heartbeat', (state: any) => {
            const label: HTMLLabelElement = this.labels.find(x => x.id === 'navbar-sconnect-key-lbl')!;
            label.style.color = state?.detail?.connected ? "#4CAF50" : "#f44336";
        });
        this.parent.eventer!.addEventListener('isConnected', (state: any) => {
            this.connected(state?.detail?.connected);
        });
        this.parent.eventer!.addEventListener('quote', (data: any) => {
            const q = data.detail;
            let spot_ltp = '0'; let fut_ltp = '0';

            if (q.symbol === this.parent.getProfileProperty('stockCode')) {
                spot_ltp = q.ltp.toFixed(2);
                this.labels[7]!.textContent = spot_ltp;
                document.title = `F:${fut_ltp}| S:${spot_ltp}`;
            }
            else if (q.symbol.endsWith('FUT')) {
                fut_ltp = q.ltp.toFixed(2);
                this.labels[5]!.textContent = fut_ltp;
                document.title = `F:${fut_ltp}| S:${spot_ltp}`;
                this.labels[3]!.textContent = new Date(q.ltt * 1000).toLocaleTimeString();
            }
        });
        this.parent.eventer!.addEventListener('latency', (data: any) => {
            this.labels[9]!.textContent = String(data.detail);
        });
    }

    private onClick(e: Event, btn: HTMLButtonElement) {
        if (btn.id === "navbar-connect-btn") {
            this.parent.connect();
        } else if (btn.id === "navbar-start-btn") {
            this.parent.start();
        } else if (btn.id === "navbar-exit-btn") {
            this.parent.exit();
        }
    }

    enableButton(name: string) {
        this.btns.find(x => x.id == name)!.disabled = false;
    }

    private disableButton(name: string) {
        this.btns.find(x => x.id == name)!.disabled = true;
    }

    connected(flag: boolean) {
        const btn = this.btns.find(x => x.id == 'navbar-connect-btn')!;
        btn.disabled = flag;
    }
}