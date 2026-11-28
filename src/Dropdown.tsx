import { Select } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import './dropdown.css';

export type Option = { value: string; label: string };

type DropdownProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly Option[];
  className?: string;
  id?: string;
  icon?: ReactNode;
  portal?: RefObject<HTMLElement | null>;
};

export function Dropdown({ label, value, onChange, options, className = '', id, icon, portal }: DropdownProps) {
  return <Select.Root value={value} items={options} modal={false} onValueChange={(next) => {
    if (next !== null) onChange(next);
  }}>
    <Select.Trigger id={id} className={`dropdown-trigger ${className}`} aria-label={label}>
      {icon ?? <><Select.Value className="dropdown-value" /><Select.Icon><ChevronDown size={16} /></Select.Icon></>}
    </Select.Trigger>
    <Select.Portal container={portal}>
      <Select.Positioner className="dropdown-positioner" sideOffset={6} align="start" alignItemWithTrigger={false} collisionPadding={12}>
        <Select.Popup className="dropdown-popup">
          <Select.List className="dropdown-list">
            {options.map((option) => <Select.Item key={option.value} value={option.value} className="dropdown-option">
              <Select.ItemText>{option.label}</Select.ItemText>
              <Select.ItemIndicator className="dropdown-check"><Check size={16} /></Select.ItemIndicator>
            </Select.Item>)}
          </Select.List>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>;
}
