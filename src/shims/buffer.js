// Buffer shim for React Native
module.exports = {
  Buffer: {
    from: (data, encoding) => {
      if (typeof data === 'string') {
        return data;
      }
      return data;
    },
    isBuffer: () => false,
    alloc: (size) => new Array(size).fill(0),
    allocUnsafe: (size) => new Array(size).fill(0),
  }
};
