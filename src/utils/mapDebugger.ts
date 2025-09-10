// Global map debugger to catch undefined map errors
let originalMap: any;

export const enableMapDebugging = () => {
  if (originalMap) return; // Already enabled
  
  originalMap = Array.prototype.map;
  
  // Override Array.prototype.map to catch errors
  Array.prototype.map = function(this: any, callback: any, thisArg?: any) {
    console.log('🗺️ MAP CALLED ON:', typeof this, this);
    
    if (this === null || this === undefined) {
      console.error('🚨 MAP ERROR: Called on null/undefined');
      console.error('🚨 Stack trace:', new Error().stack);
      return [];
    }
    
    if (!Array.isArray(this)) {
      console.error('🚨 MAP ERROR: Called on non-array:', typeof this, this);
      console.error('🚨 Stack trace:', new Error().stack);
      return [];
    }
    
    return originalMap.call(this, callback, thisArg);
  };
  
  console.log('🗺️ Map debugging enabled');
};

export const disableMapDebugging = () => {
  if (originalMap) {
    Array.prototype.map = originalMap;
    originalMap = null;
    console.log('🗺️ Map debugging disabled');
  }
};