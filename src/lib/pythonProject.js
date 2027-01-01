/** Shared rules for Python projects. @module lib/pythonProject */
export const PYTHON_FILE_RE = /^[\w-]+\.(py|txt|csv|json)$/i;
export const PYTHON_FILE_ERROR = 'Use a .py, .txt, .csv or .json file name.';
export const PYTHON_ENTRY = 'main.py';
export const PYTHON_STARTER = `import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 10, 200)
plt.plot(x, np.sin(x))
plt.title("Hello from CloverCode")
plt.show()
`;
