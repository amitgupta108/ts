import { HTMLContainer } from "./container.js";
import type { Container } from "../../utils/interfaces.js";
import type { EventMessage } from "../../utils/types.js";

export class TabGroup implements Container {
	name: string;
	self: HTMLDivElement;
	private label_group: HTMLDivElement;
	private labels!: string[];
	private panes: HTMLContainer[] = [];
	private eventer?: EventTarget;

	listener = (e: MouseEvent) => {
		e.stopPropagation();
		const target = e.target as HTMLDivElement;
		this.switchTabs(target.textContent as string);
	};

	constructor(name: string, containerid: string) {
		this.self = HTMLContainer.getInstance(containerid).self;
		this.name = name;

		this.self.classList.add("content-box");
		this.label_group = document.createElement("div");
		this.label_group.className = "tabs";
		this.self.appendChild(this.label_group);
	}

	createBasketToggle(): void {
		let toggle = document.createElement('input');
		toggle.type = 'checkbox';
		toggle.id = 'basket-toggle';

		let span = document.createElement('span');
		span.classList.add('slider');
		span.classList.add('round');

		const label = document.createElement('label');
		label.classList.add('switch');
		label.append(toggle, span);

		this.label_group.querySelector('.action-tab')!.prepend(label);
	}

	render(names: string[], eventer: EventTarget) {
		this.eventer = eventer;
		this.eventer.addEventListener('tg-tab-change', (e: Event) => {
			if ((e as CustomEvent).detail.tg === this.name)
				this.handleComponentEvent((e as CustomEvent).detail);
		});

		this.labels = names;
		const len = names.length;

		for (var i = 0; i < len; i++) {
			const label_pane = document.createElement("div") as HTMLDivElement;
			label_pane.id = `${this.name}_${names[i]}`;
			label_pane.textContent = names[i]!;
			label_pane.classList.add("tab");
			label_pane.addEventListener('click', (e) => this.listener(e));

			const content_pane = HTMLContainer.getInstance(`${this.name}_${names[i]}_content`);
			this.panes.push(content_pane);
			content_pane.self.classList.add("tab-content");

			if (i === 0) {
				label_pane.classList.add("active-label");
				content_pane.self.classList.add("active-content");
			}
			this.label_group.appendChild(label_pane);
			this.self.appendChild(content_pane.self);
		}
		this.options();
	}

	private options(): void {
		const action_tab = document.createElement('div');

		action_tab.classList.add('action-tab');
		for (let i = 0; i < this.labels.length; i++) {
			const btn = document.createElement('button');
			btn.addEventListener('click', (e: MouseEvent) => {
				this.handleEvent(btn.id as string);
			});
			btn.textContent = i === 0 ? '>' : i === 1 ? '||' : i === 2 ? '^' : '-';
			btn.id = i === 0 ? 'run-btn' : i === 1 ? 'stop-btn' : i === 2 ? 'load-btn' : 'other-btn';
			btn.classList.add('smallbutton');
			btn.classList.add('order');
			action_tab.appendChild(btn);
		}
		this.label_group.appendChild(action_tab);
	}

	handleEvent(btnid: string) {
		let c = this.getActiveContainer() as HTMLContainer;
		this.eventer!.dispatchEvent(new CustomEvent(`${this.name}_tgpanel`, { detail: { recipient: c.self.id, key: btnid } }));
	}

	handleComponentEvent(message: EventMessage): void {
		if (message.recipient === this.name) {
			this.switchTabs(message.key);
		}
	}

	getActiveContainer(): HTMLContainer | undefined {
		return this.panes.find((c: HTMLContainer) => c.self.classList.contains('active-content'));
	}

	add(name: string, div: HTMLDivElement): void {
		const pane = this.getContentPane(name);
		if (pane)
			pane.appendChild(div);
	}

	getContentPane(name: string): HTMLDivElement | null {
		return document.getElementById(`${this.name}_${name}_content`) as HTMLDivElement | null;
	}

	getActiveContentPane(): HTMLDivElement {
		const c = this.self.querySelector('.active-content') as HTMLDivElement;
		if (c)
			return c;

		throw new Error(`No active content pane found in ${this.self.id}`);
	}

	getActiveTabLabel(): string {
		const tab = this.self.querySelector('.active-label') as HTMLDivElement;
		if (tab)
			return tab.textContent as string;

		throw new Error(`No active tab label found in ${this.self.id}`);
	}

	getContentPaneforTab(label: string): HTMLDivElement {
		const c = this.self.querySelector(`#${this.name}_${label}_content`) as HTMLDivElement;
		if (c)
			return c;

		throw new Error(`No content pane found for tab ${label}`);
	}

	getLabel(index: number): string | null {
		return this.labels[index] || null;
	}

	getTabByLabel(label: string): HTMLDivElement | null {
		return this.self.querySelector(`#${this.name}_${label}`) as HTMLDivElement | null;
	}

	switchTabs(name: string) {
		const tabs = this.label_group.children;
		const panes = this.self.querySelectorAll('div[id$="_content"]');

		for (var i = 0; i < tabs.length - 1; i++) {
			(tabs[i] as HTMLElement).classList.remove("active-label");
			(panes[i] as HTMLElement).classList.remove("active-content");
		}

		this.getContentPaneforTab(name).classList.add('active-content');
		(this.getTabByLabel(name) as HTMLElement).classList.add('active-label');
	}

	isBasketEnabled(): boolean {
		return (this.self.querySelector('#basket-toggle') as HTMLInputElement).checked;
	}

	disableBasketToggle(flag: boolean) {
		(this.self.querySelector('#basket-toggle') as HTMLInputElement).disabled = flag;
	}

	addEventListener(type: string, listener: EventListenerObject): void {
		this.self.addEventListener(type, listener);
	}
}