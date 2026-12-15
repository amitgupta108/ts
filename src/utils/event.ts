/*
export class AppEvent<T> extends CustomEvent<T> {
    containerid: string;
    targetid: string;
    constructor(type: string, containerid: string, targetid: string, detail?: T) {
        super(type, { detail: detail } as CustomEventInit<T>);
        this.containerid = containerid;
        this.targetid = targetid;
    }
}

const AppEvents = {
    RUN_BT_ORDER: 'run_bt_order',
    STOP_BT_ORDER: 'stop_bt_order',
    LOAD_BT_ORDER: 'load_bt_order',
    OTHER_BT_ORDER: 'other_bt_order'
}
*/