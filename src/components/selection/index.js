// Selection Components
export { default as SingleSelectCard } from './SingleSelectCard';
export { default as MultiSelectCard } from './MultiSelectCard';
export { default as DropdownSelect } from './DropdownSelect';
export { default as SliderSelect } from './SliderSelect';
export { default as SwitchSelect, SwitchSelectList } from './SwitchSelect';

// Common selection types and utilities
export const SelectionTypes = {
  SINGLE: 'single',
  MULTI: 'multi',
  DROPDOWN: 'dropdown',
  SLIDER: 'slider',
  SWITCH: 'switch',
};

export const SelectionUtils = {
  // Utility to convert array of strings to options format
  arrayToOptions: (items, config = {}) => {
    const { 
      idKey = 'id', 
      titleKey = 'title', 
      descriptionKey = 'description',
      addDescription = false 
    } = config;
    
    return items.map((item, index) => {
      if (typeof item === 'string') {
        return {
          id: item,
          title: item,
          ...(addDescription && { description: `Option ${index + 1}` })
        };
      }
      
      return {
        id: item[idKey] || item.id || index,
        title: item[titleKey] || item.title || item.name || item.label,
        description: item[descriptionKey] || item.description,
        ...item
      };
    });
  },

  // Utility to validate selection constraints
  validateSelection: (selectedValues, options, constraints = {}) => {
    const { 
      minSelections = 0, 
      maxSelections = null, 
      required = false 
    } = constraints;
    
    const selectedCount = Array.isArray(selectedValues) 
      ? selectedValues.length 
      : selectedValues ? 1 : 0;
    
    const errors = [];
    
    if (required && selectedCount === 0) {
      errors.push('Selection is required');
    }
    
    if (selectedCount < minSelections) {
      errors.push(`Must select at least ${minSelections} option(s)`);
    }
    
    if (maxSelections !== null && selectedCount > maxSelections) {
      errors.push(`Cannot select more than ${maxSelections} option(s)`);
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  },

  // Utility to get selected option details
  getSelectedDetails: (selectedValues, options) => {
    if (!Array.isArray(selectedValues)) {
      selectedValues = selectedValues ? [selectedValues] : [];
    }
    
    return selectedValues.map(value => 
      options.find(option => option.id === value)
    ).filter(Boolean);
  }
}; 