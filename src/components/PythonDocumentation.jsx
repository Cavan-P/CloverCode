/**
 * Python documentation with starter examples.
 * @module components/PythonDocumentation
 */
const EXAMPLES = [
  [
    'Print and input',
    'Type your answer under the preview and press Enter.',
    'name = input("Name? ")\nprint("Hello,", name)',
  ],
  [
    'Graphs with Matplotlib',
    'plt.show() puts the figure in the preview. seaborn works the same way.',
    'import numpy as np\nimport matplotlib.pyplot as plt\n\nx = np.linspace(-5, 5, 200)\nplt.plot(x, x ** 2)\nplt.show()',
  ],
  [
    'Interactive charts with Plotly',
    'Hover and zoom in the preview.',
    'import plotly.express as px\n\npx.bar(x=["a", "b", "c"], y=[3, 1, 2]).show()',
  ],
  [
    'Turtle drawing',
    'The finished drawing appears. Clicks and keys are not supported.',
    'import turtle\n\nfor i in range(36):\n    turtle.circle(80)\n    turtle.left(10)',
  ],
  [
    'pygame animation',
    'Keyboard and mouse work after you click the picture. No sound, and do not call convert() on images.',
    'import pygame\n\nscreen = pygame.display.set_mode((300, 200))\nclock = pygame.time.Clock()\nfor x in range(300):\n    screen.fill("black")\n    pygame.draw.circle(screen, "green", (x, 100), 20)\n    pygame.display.flip()\n    clock.tick(30)',
  ],
  [
    'Algebra with SymPy',
    'pandas, SciPy and scikit-learn also load when you import them.',
    'import sympy as sp\n\nx = sp.symbols("x")\nprint(sp.solve(x**2 - 5*x + 6, x))',
  ],
];

export default function PythonDocumentation() {
  return (
    <article>
      <h2>Python</h2>
      <p>
        Python runs in your browser. The first run takes longer while it and
        your libraries download. Press Stop to end an endless loop.
      </p>
      {EXAMPLES.map(([title, note, code]) => (
        <section key={title}>
          <h3>{title}</h3>
          <p>{note}</p>
          <pre>
            <code>{code}</code>
          </pre>
        </section>
      ))}
    </article>
  );
}
