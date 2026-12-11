import type { FunctionComponent } from 'react';
import { BryntumDemoHeader } from '@bryntum/core-react-community';
import { BryntumGrid } from '@bryntum/grid-react-community';
import { gridProps } from './DemoConfig';
import './App.scss';

const App : FunctionComponent = () => (
    <>
        {/* BryntumDemoHeader component is used for Bryntum example styling only and can be removed */}
        <BryntumDemoHeader/>
        <BryntumGrid {...gridProps}/>
    </>
);

export default App;
