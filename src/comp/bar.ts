import { UIApp } from '../app/ui.js';
import { HTMLContainer } from './html/container.js';
import type { UIComponent } from '../utils/interfaces.js';
import type { EventMessage } from '../utils/types.js';

export class Bar implements UIComponent {
    private parent: UIApp;
    container: HTMLContainer;
    panel: HTMLDivElement;
    name: string;
    constructor(id: string, parent: UIApp) {
        this.name = 'infobar';
        this.parent = parent;
        this.container = HTMLContainer.getInstance(id);

        this.panel = document.createElement('div');
        this.panel.classList.add('infobar');
        this.container.self.appendChild(this.panel);
    }

    init() {
        const btn_set_1_div = document.createElement('div');
        btn_set_1_div.classList.add('bar-btn-set');
        this.panel.appendChild(btn_set_1_div);

        const html_btn_set_1 = this.itemSet(
            [{ key: 'authcode', type: 'input', text: '' },
            { key: 'auth', type: 'button', text: 'Submit' }]
        );

        btn_set_1_div.append(...html_btn_set_1);
    }

    private itemSet(controls: { key: string, type: string, text: string }[]): Array<HTMLInputElement | HTMLButtonElement> {
        const item_set: Array<HTMLInputElement | HTMLButtonElement> = [];

        for (const control of controls) {
            const item = document.createElement(control.type) as HTMLInputElement | HTMLButtonElement;
            if (control.type === 'input') {
                item.type = 'text';
                item.id = `${this.name}-${control.key}-tb`;
                item.classList.add('bar-tb');
                item.value = '';
                item_set.push(item);
            } else if (control.type === 'button') {
                item.innerText = control.text;
                item.id = `${this.name}-${control.key}-btn`;
                item.addEventListener('click', (e: Event) => this.onClick(e as MouseEvent, item as HTMLButtonElement));
                item_set.push(item);
            }
        }
        return item_set;
    }

    onClick(e: MouseEvent, btn: HTMLButtonElement) {
        if (btn.id === 'infobar-auth-btn') {
            const authcode_tb = (document.querySelector('#infobar-authcode-tb') as HTMLInputElement);
            if (authcode_tb.value !== '') {
                this.parent.eventer?.dispatchEvent(new CustomEvent('infobar', { detail: { recipient: 'uiapp', key: 'authcode', value: authcode_tb.value } }));
                authcode_tb.value = '';
            }
        }
    }

    handleContainerEvent(message: { recipient: string; key: string; value: string; }): void {

    }
}