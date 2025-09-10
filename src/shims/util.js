// Util polyfill for React Native
module.exports = {
  inherits: (ctor, superCtor) => {
    ctor.super_ = superCtor;
    ctor.prototype = Object.create(superCtor.prototype, {
      constructor: {
        value: ctor,
        enumerable: false,
        writable: true,
        configurable: true
      }
    });
  },
  isArray: Array.isArray,
  isBuffer: () => false,
  isDate: (obj) => obj instanceof Date,
  isError: (obj) => obj instanceof Error,
  isFunction: (obj) => typeof obj === 'function',
  isNull: (obj) => obj === null,
  isNullOrUndefined: (obj) => obj == null,
  isNumber: (obj) => typeof obj === 'number',
  isObject: (obj) => typeof obj === 'object' && obj !== null,
  isPrimitive: (obj) => {
    return obj === null || (typeof obj !== 'object' && typeof obj !== 'function');
  },
  isString: (obj) => typeof obj === 'string',
  isUndefined: (obj) => obj === undefined
};
