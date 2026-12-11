import type { BryntumGridProps } from '@bryntum/grid-vue-community';
import { colorColumn, gridConfig } from './lib/gridConfig';

export const gridProps = {
    ...gridConfig,



    columns : [
        ...gridConfig.columns,
        {
            ...colorColumn,
            vue : true,
            // ColorRenderer is registered globally in main.ts
            renderer({ value } : { value : string }) {
                return { is : 'ColorRenderer', value };
            }
        }
    ]
} satisfies BryntumGridProps;
