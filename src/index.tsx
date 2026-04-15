#!/usr/bin/env node
import React from 'react';
import {render} from 'ink';
import {App} from './app/App';

render(<App initialBaseDir={process.argv[2]} />);
