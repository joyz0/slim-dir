import React from 'react';
import {describe, expect, it} from 'vitest';
import {render} from 'ink-testing-library';
import {App} from '../../src/app/App';

describe('App shell', () => {
  it('renders every project type as selected by default', () => {
    const {lastFrame} = render(<App initialBaseDir="/tmp/workspace" />);
    const frame = lastFrame();

    expect(frame).toContain('[x] Node.js');
    expect(frame).toContain('[x] Python');
    expect(frame).toContain('[x] Java');
    expect(frame).toContain('[x] Go');
    expect(frame).toContain('[x] Rust');
  });
});
