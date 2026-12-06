export class AppEvent extends Event {
    componentName: string;
    action: string;
    constructor(type: string, componentName: string, action: string) {
        super(type);
        this.componentName = componentName;
        this.action = action;
    }
}

const AppEvents = {
    RUN_BT_ORDER: 'run_bt_order',
    STOP_BT_ORDER: 'stop_bt_order',
    LOAD_BT_ORDER: 'load_bt_order',
    OTHER_BT_ORDER: 'other_bt_order'
}