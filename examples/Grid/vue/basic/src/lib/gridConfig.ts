import type { ColumnConfig, GridConfig } from '@bryntum/grid-community';
import { data } from './grid.data';

// Framework neutral, each framework demo spreads it into the props of its own Grid wrapper
export const gridConfig = {
    columns : [
        {
            type   : 'column',
            text   : 'Name',
            field  : 'name',
            flex   : 2,
            editor : {
                type     : 'textfield',
                required : true
            }
        },
        {
            type  : 'number',
            text  : 'Age',
            field : 'age',
            width : 100
        },
        {
            type  : 'column',
            text  : 'City',
            field : 'city',
            flex  : 1
        },
        {
            type  : 'column',
            text  : 'Food',
            field : 'food',
            flex  : 1
        }
    ],

    data
} satisfies Partial<GridConfig>;

// Each framework demo adds the renderer, the color swatch is a component of its own framework
export const colorColumn = {
    type   : 'column',
    text   : 'Color',
    field  : 'color',
    width  : 100,
    editor : false,
    align  : 'center'
} satisfies Partial<ColumnConfig>;
