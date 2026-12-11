import type { BryntumGridProps } from '@bryntum/grid-react-community';
import ColorRenderer from './components/ColorRenderer';
import { colorColumn, gridConfig } from './lib/gridConfig';

export const gridProps = {
    ...gridConfig,



    columns : [
        ...gridConfig.columns,
        {
            ...colorColumn,
            renderer : ({ value } : { value : string }) => <ColorRenderer value={value}/>
        }
    ]
} satisfies BryntumGridProps;
