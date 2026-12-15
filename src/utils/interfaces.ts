export interface Container {
    self: HTMLDivElement;

    handleComponentEvent(message: { recipient: string, key: string, value: string }): void;
}

export interface UIComponent {
    container: Container;

    handleContainerEvent(message: { recipient: string, key: string, value: string }): void;
}