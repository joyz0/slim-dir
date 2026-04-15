import React from 'react';
import {Box, Text} from 'ink';

export interface MultiSelectListItem {
  label: string;
  selected: boolean;
  focused: boolean;
}

export function MultiSelectList({items}: {items: MultiSelectListItem[]}) {
  return (
    <Box flexDirection="column">
      {items.map(item => (
        <Text key={item.label} color={item.focused ? 'cyan' : undefined}>
          {item.focused ? '› ' : '  '}
          [{item.selected ? 'x' : ' '}] {item.label}
        </Text>
      ))}
    </Box>
  );
}
