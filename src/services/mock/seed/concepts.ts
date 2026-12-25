import type { Subject } from '@/types'

/**
 * Curated study content behind the demo engine. Everything the demo tutor,
 * notes, flashcards and knowledge graph say about these topics starts here.
 */
export interface Concept {
  id: string
  subject: Subject
  name: string
  aliases: string[]
  definition: string
  explanation: string
  example: string
  analogy: string
  takeaways: string[]
  terms: [term: string, meaning: string][]
  formula?: { label: string; tex: string }
  related: string[]
  /** Textbook-style passages used as the sample document text. */
  passages: string[]
}

export const CONCEPTS: Concept[] = [
  {
    id: 'bias-variance',
    subject: 'Machine Learning',
    name: 'Bias and variance',
    aliases: ['bias variance', 'bias-variance', 'overfitting', 'underfitting', 'overfit', 'underfit', 'bias', 'variance'],
    definition: 'The trade-off between error from a model that is too simple and error from one that is too sensitive to its training data.',
    explanation:
      'A model can be wrong in two different ways. **Bias** is the error you get when the model is too simple to capture the pattern. **Variance** is the error you get when the model reacts to quirks of the particular training set.\n\nMaking a model more flexible lowers bias and raises variance. The best model for new data sits where the *sum* of the two is smallest, not where training error is smallest.',
    example:
      'You fit house prices with three models:\n\n| Model | Training error | Test error |\n|---|---|---|\n| Straight line | High | High |\n| Cubic curve | Low | Low |\n| Degree-15 curve | Almost zero | High |\n\nThe line underfits (high bias). The degree-15 curve overfits (high variance).',
    analogy:
      'Think of preparing for an exam. Someone who skims one summary misses the ideas entirely: that is **bias**. Someone who memorizes last year’s paper word for word is lost when the questions change: that is **variance**. You want to understand the method well enough to handle a question you have not seen.',
    takeaways: [
      'High training error and high test error point to high bias.',
      'Low training error with high test error points to high variance.',
      'More data reduces variance but does not fix bias.',
    ],
    terms: [
      ['Bias', 'Error caused by assumptions that are too simple for the data.'],
      ['Variance', 'How much the model would change if it were trained on a different sample.'],
      ['Overfitting', 'Learning the noise in the training set as if it were signal.'],
    ],
    formula: { label: 'Expected squared error', tex: '\\mathbb{E}[(y-\\hat f(x))^2] = \\text{Bias}^2 + \\text{Variance} + \\sigma^2' },
    related: ['regularization', 'model-evaluation', 'decision-trees'],
    passages: [
      'Every supervised model makes two kinds of avoidable error. Bias is the error introduced by assumptions that are too simple for the problem. Variance is the error introduced by sensitivity to the particular training sample.',
      'Increasing model flexibility reduces bias and increases variance. Test error therefore follows a U-shaped curve: it falls while the model is learning structure and rises once it begins to learn noise.',
      'A large gap between training error and validation error is a sign of high variance. When both errors are high and close together, the model has high bias and collecting more data will not help.',
    ],
  },
  {
    id: 'gradient-descent',
    subject: 'Machine Learning',
    name: 'Gradient descent',
    aliases: ['gradient descent', 'sgd', 'stochastic gradient', 'learning rate', 'optimiser', 'optimizer'],
    definition: 'An iterative method that lowers a loss function by repeatedly stepping against its gradient.',
    explanation:
      'The **gradient** tells you which direction makes the loss grow fastest. Gradient descent takes a small step the *opposite* way, recalculates the gradient and repeats.\n\nThe size of each step is the **learning rate**. Too small and training crawls. Too large and the steps overshoot, so the loss bounces around or grows.',
    example:
      'Minimize $f(w) = w^2$ starting at $w = 4$ with a learning rate of $0.1$. The gradient is $2w$.\n\n```python\nw = 4.0\nfor step in range(5):\n    w -= 0.1 * 2 * w\n    print(step, round(w, 3))\n# 3.2, 2.56, 2.048, 1.638, 1.311\n```\n\nEach step shrinks $w$ by 20 percent as it approaches the minimum at zero.',
    analogy:
      'Imagine walking down a foggy hill. You cannot see the valley, but you can feel which way the ground slopes under your feet. You step downhill, feel again and repeat. The **learning rate** is your stride: tiny steps take all day, and giant leaps can carry you over the valley and up the other side.',
    takeaways: [
      'Move against the gradient, never along it.',
      'The learning rate is usually the first setting worth tuning.',
      'Mini-batches trade a noisier gradient for much faster updates.',
    ],
    terms: [
      ['Gradient', 'The vector of partial derivatives of the loss with respect to each parameter.'],
      ['Learning rate', 'The multiplier that sets how far each update moves.'],
      ['Mini-batch', 'A small random sample used to estimate the gradient.'],
    ],
    formula: { label: 'Update rule', tex: 'w_{t+1} = w_t - \\eta\\, \\nabla L(w_t)' },
    related: ['backpropagation', 'regularization', 'neural-networks'],
    passages: [
      'Gradient descent minimizes a differentiable loss by moving the parameters a small distance in the direction of steepest decrease. The learning rate controls the length of that movement.',
      'Stochastic gradient descent estimates the gradient from a mini-batch instead of the whole dataset. The estimate is noisier, but each update is far cheaper, so the model usually improves sooner.',
      'If the learning rate is too large the loss oscillates or diverges. If it is too small, training is stable but slow. A common practice is to reduce the learning rate as training progresses.',
    ],
  },
  {
    id: 'regularization',
    subject: 'Machine Learning',
    name: 'Regularization',
    aliases: ['regularization', 'regularisation', 'l1', 'l2', 'lasso', 'ridge', 'weight decay', 'dropout'],
    definition: 'Any technique that limits model complexity during training so the model generalizes better.',
    explanation:
      'Regularization adds a cost for complexity. The model then has to *justify* each large weight by reducing the error enough to pay for it.\n\n**L2** (ridge) shrinks all weights smoothly. **L1** (lasso) can push some weights to exactly zero, which removes those features.',
    example:
      'With 200 features and 150 rows, plain linear regression can fit the training data perfectly and fail on new rows. Adding an L1 penalty might keep 12 features and set the rest to zero, which gives a slightly worse training fit and a much better test score.',
    analogy:
      'It is like packing with a baggage fee. You can bring anything, but every kilo costs you, so you only pack what earns its place. **L2** makes everything a little lighter. **L1** makes you leave whole items at home.',
    takeaways: [
      'Regularization raises bias slightly to lower variance.',
      'L1 selects features and L2 shrinks them.',
      'Tune the penalty strength on validation data, never on the test set.',
    ],
    terms: [
      ['L1 penalty', 'Adds the sum of absolute weights to the loss.'],
      ['L2 penalty', 'Adds the sum of squared weights to the loss.'],
      ['Dropout', 'Randomly switches off units during training so the network cannot rely on any one of them.'],
    ],
    formula: { label: 'Ridge objective', tex: 'L(w) = \\sum_i (y_i - w^\\top x_i)^2 + \\lambda \\lVert w \\rVert_2^2' },
    related: ['bias-variance', 'gradient-descent'],
    passages: [
      'Regularization discourages overly complex solutions by adding a penalty to the training loss. The strength of the penalty is a hyperparameter chosen on validation data.',
      'The L2 penalty shrinks weights toward zero without eliminating them. The L1 penalty can set weights to exactly zero, so it also performs feature selection.',
      'Dropout is a form of regularization for neural networks. During training each unit is disabled with a fixed probability, which prevents units from depending too heavily on one another.',
    ],
  },
  {
    id: 'decision-trees',
    subject: 'Machine Learning',
    name: 'Decision trees',
    aliases: ['decision tree', 'random forest', 'entropy', 'information gain', 'gini'],
    definition: 'A model that predicts by asking a sequence of simple questions about the features.',
    explanation:
      'A decision tree splits the data again and again. At each node it picks the question that makes the resulting groups as **pure** as possible, measured with entropy or Gini impurity.\n\nA single deep tree overfits easily. A **random forest** averages many trees, each grown on a random sample of rows and features.',
    example:
      'To predict whether a student passes, the first split might be *“More than 4 hours of revision?”*. If yes, 90 percent pass. If no, the tree asks a second question about attendance. Reading a prediction means following one path from root to leaf.',
    analogy:
      'It is the game of twenty questions. A good first question (“Is it alive?”) rules out half the possibilities. A poor one (“Is it a pelican?”) rules out almost nothing. The tree always looks for the question that narrows things down the most.',
    takeaways: [
      'Splits are chosen greedily to increase purity.',
      'Deep single trees have high variance.',
      'Forests reduce variance by averaging trees that make different mistakes.',
    ],
    terms: [
      ['Entropy', 'A measure of how mixed the classes in a group are.'],
      ['Information gain', 'The drop in entropy produced by a split.'],
      ['Pruning', 'Removing branches that do not improve validation performance.'],
    ],
    formula: { label: 'Entropy', tex: 'H(S) = -\\sum_{c} p_c \\log_2 p_c' },
    related: ['bias-variance', 'model-evaluation', 'trees'],
    passages: [
      'A decision tree partitions the feature space with a sequence of yes or no questions. Each split is chosen to maximize information gain, which is the reduction in entropy it produces.',
      'Unrestricted trees grow until every leaf is pure and therefore overfit. Limiting depth, requiring a minimum number of samples per leaf and pruning all reduce variance.',
      'A random forest trains many trees on bootstrap samples and considers a random subset of features at each split. Averaging their predictions lowers variance without adding much bias.',
    ],
  },
  {
    id: 'model-evaluation',
    subject: 'Machine Learning',
    name: 'Model evaluation',
    aliases: ['precision', 'recall', 'f1', 'accuracy', 'confusion matrix', 'cross validation', 'cross-validation', 'model evaluation', 'roc'],
    definition: 'Measuring how well a model performs on data it was not trained on, with a metric that matches the goal.',
    explanation:
      '**Accuracy** counts how often the model is right. It misleads when one class is rare.\n\n**Precision** asks: of the cases I flagged, how many were real? **Recall** asks: of the real cases, how many did I flag? Raising one usually lowers the other, and the **F1 score** balances them.',
    example:
      'Out of 1,000 emails, 50 are spam. A filter flags 40, and 36 of those really are spam.\n\n- Precision = 36 / 40 = **90%**\n- Recall = 36 / 50 = **72%**\n\nA filter that never flags anything would score 95 percent accuracy and catch no spam at all.',
    analogy:
      'Picture a fishing net. **Recall** is how much of the shoal you caught. **Precision** is how much of the catch is fish rather than weeds. A huge net gets every fish and plenty of weeds. A tiny one brings up clean fish and leaves most behind.',
    takeaways: [
      'Pick the metric from the cost of each kind of mistake.',
      'Do not trust accuracy on imbalanced data.',
      'Keep a test set that you use once, at the end.',
    ],
    terms: [
      ['Precision', 'True positives divided by everything the model flagged.'],
      ['Recall', 'True positives divided by everything it should have flagged.'],
      ['Cross-validation', 'Rotating the validation fold so every row is used for checking once.'],
    ],
    formula: { label: 'F1 score', tex: 'F_1 = 2\\cdot\\frac{\\text{precision}\\cdot\\text{recall}}{\\text{precision}+\\text{recall}}' },
    related: ['bias-variance', 'bayes'],
    passages: [
      'Accuracy is the fraction of predictions that are correct. On imbalanced data it can be high even when the model ignores the minority class completely.',
      'Precision is the proportion of positive predictions that are correct. Recall is the proportion of actual positives that the model finds. The F1 score is their harmonic mean.',
      'In k-fold cross-validation the data is divided into k parts. The model is trained k times, each time holding out a different part, and the k scores are averaged.',
    ],
  },
  {
    id: 'neural-networks',
    subject: 'Deep Learning',
    name: 'Neural networks',
    aliases: ['neural network', 'neural net', 'perceptron', 'activation', 'relu', 'hidden layer', 'mlp'],
    definition: 'Layers of simple units, each a weighted sum followed by a non-linear function.',
    explanation:
      'Each unit multiplies its inputs by **weights**, adds a **bias** and passes the total through an **activation function**. Stack enough units in layers and the network can represent very complicated functions.\n\nThe non-linearity matters. Without it, any number of layers collapses into one linear model.',
    example:
      'One unit with inputs $x = (2, 3)$, weights $w = (0.5, -1)$ and bias $b = 1$:\n\n$$z = 0.5\\cdot 2 - 1\\cdot 3 + 1 = -1$$\n\nWith ReLU the output is $\\max(0, -1) = 0$, so this unit stays silent for that input.',
    analogy:
      'Think of a panel of reviewers. The first row checks tiny details, the next combines those reports into bigger observations, and the last makes the decision. Training is the panel learning **whose opinion to weigh more**.',
    takeaways: [
      'Unit = weighted sum + bias + activation.',
      'Non-linear activations are what make depth useful.',
      'Early layers learn simple features and later layers combine them.',
    ],
    terms: [
      ['Activation function', 'The non-linear function applied to a unit’s weighted sum.'],
      ['ReLU', 'Outputs the input when it is positive and zero otherwise.'],
      ['Hidden layer', 'Any layer between the input and the output.'],
    ],
    formula: { label: 'One layer', tex: 'a = \\sigma(Wx + b)' },
    related: ['backpropagation', 'cnn', 'attention', 'gradient-descent'],
    passages: [
      'A neural network is composed of layers of units. Each unit computes a weighted sum of its inputs, adds a bias and applies a non-linear activation function.',
      'Without non-linear activations a stack of layers is equivalent to a single linear transformation. ReLU is widely used because it is cheap to compute and keeps gradients large for positive inputs.',
      'Networks learn hierarchical representations. Layers near the input respond to simple patterns, and deeper layers combine them into more abstract features.',
    ],
  },
  {
    id: 'backpropagation',
    subject: 'Deep Learning',
    name: 'Backpropagation',
    aliases: ['backpropagation', 'backprop', 'back propagation', 'chain rule', 'vanishing gradient'],
    definition: 'An efficient way to compute how much each weight contributed to the loss, using the chain rule from output to input.',
    explanation:
      'Training needs the gradient of the loss for *every* weight. Backpropagation gets all of them in one backward sweep.\n\n1. **Forward pass:** compute the prediction and store each layer’s output.\n2. **Loss:** compare the prediction with the target.\n3. **Backward pass:** apply the chain rule from the last layer to the first, reusing each result.\n\nThe optimizer then uses those gradients to update the weights.',
    example:
      'Take $\\hat y = w x$ with $x = 3$, $w = 2$, target $y = 9$ and loss $L = (\\hat y - y)^2$.\n\n$$\\frac{\\partial L}{\\partial w} = 2(\\hat y - y)\\cdot x = 2(6-9)\\cdot 3 = -18$$\n\nThe gradient is negative, so increasing $w$ lowers the loss. That makes sense: the prediction was too small.',
    analogy:
      'A restaurant gets a complaint about a salty dish. The manager asks the waiter, who asks the chef, who asks whoever made the stock. At each step, the blame is divided according to **how much that person influenced the result**. Everyone then adjusts by their own share.',
    takeaways: [
      'Backpropagation computes gradients. The optimizer does the updating.',
      'Each layer reuses the gradient from the layer after it.',
      'Multiplying many small derivatives makes gradients vanish in deep networks.',
    ],
    terms: [
      ['Chain rule', 'The derivative of a composition is the product of the derivatives.'],
      ['Forward pass', 'Running inputs through the network to get a prediction.'],
      ['Vanishing gradient', 'Gradients that shrink toward zero as they travel to early layers.'],
    ],
    formula: { label: 'Chain rule through a layer', tex: '\\frac{\\partial L}{\\partial W^{(l)}} = \\delta^{(l)} \\, (a^{(l-1)})^\\top' },
    related: ['neural-networks', 'gradient-descent'],
    passages: [
      'Backpropagation applies the chain rule from the output layer to the input layer. It computes the gradient of the loss with respect to every weight in a single backward pass.',
      'Each layer receives the gradient from the layer above, multiplies it by its own local derivative and passes the result on. Storing the activations from the forward pass makes this efficient.',
      'When activation derivatives are smaller than one, repeated multiplication causes gradients to vanish in early layers. ReLU activations, residual connections and careful initialization reduce the problem.',
    ],
  },
  {
    id: 'cnn',
    subject: 'Deep Learning',
    name: 'Convolutional networks',
    aliases: ['convolution', 'convolutional', 'cnn', 'cnns', 'pooling', 'filter', 'kernel'],
    definition: 'Networks that slide small shared filters across an input to detect local patterns wherever they appear.',
    explanation:
      'A convolutional layer uses one small **filter** at every position of the image. The filter learns to respond to a pattern such as an edge.\n\nSharing the same weights everywhere means far fewer parameters, and a pattern learned in one corner is recognized in every other.',
    example:
      'A $32\\times32$ image with a $5\\times5$ filter, stride 1 and no padding gives a feature map of size\n\n$$32 - 5 + 1 = 28$$\n\nso the output is $28\\times28$. The filter has only $25$ weights plus a bias, however large the image is.',
    analogy:
      'Imagine searching a large map with a small magnifying glass, looking for bridges. You do not need a new idea of “bridge” for every city. You slide **the same glass** over the whole map and mark each place it matches.',
    takeaways: [
      'Weight sharing keeps the parameter count small.',
      'Pooling shrinks feature maps and adds tolerance to small shifts.',
      'Stacked layers see progressively larger regions of the image.',
    ],
    terms: [
      ['Filter', 'A small grid of learned weights applied at every position.'],
      ['Feature map', 'The output of one filter across the whole input.'],
      ['Stride', 'How many pixels the filter moves at each step.'],
    ],
    formula: { label: 'Output size', tex: 'o = \\left\\lfloor\\frac{n + 2p - k}{s}\\right\\rfloor + 1' },
    related: ['neural-networks', 'attention'],
    passages: [
      'A convolutional layer slides a small filter over the input and computes a dot product at each position. Because the same weights are reused, the layer needs far fewer parameters than a fully connected one.',
      'Pooling reduces the spatial size of feature maps, usually by keeping the largest value in each region. This lowers computation and makes the representation less sensitive to small translations.',
      'The receptive field of a unit is the area of the input that affects it. Stacking convolutional layers enlarges the receptive field, so deeper units respond to larger structures.',
    ],
  },
  {
    id: 'attention',
    subject: 'Deep Learning',
    name: 'Attention and transformers',
    aliases: ['attention', 'transformer', 'transformers', 'self-attention', 'query key value', 'llm', 'language model'],
    definition: 'A mechanism that lets each token gather information from the other tokens, weighted by relevance.',
    explanation:
      'Every token produces three vectors: a **query** (what am I looking for?), a **key** (what do I offer?) and a **value** (what do I pass on?).\n\nComparing a query with every key gives relevance scores. Softmax turns them into weights, and the output is the weighted average of the values. Transformers stack this many times and drop recurrence completely, so all positions are processed in parallel.',
    example:
      'In *“The trophy did not fit in the case because **it** was too big”*, the query for “it” matches the key for “trophy” more strongly than “case”. The new vector for “it” is therefore built mostly from “trophy”.',
    analogy:
      'You walk into a library with a question (**query**). Each book has a label on its spine (**key**) and contents inside (**value**). You compare your question with every label, spend most of your time on the best matches and leave with a blend of what they said.',
    takeaways: [
      'Attention weights come from query and key similarity.',
      'Dividing by the square root of the key size keeps the softmax from saturating.',
      'Attention ignores order, so positions have to be added separately.',
    ],
    terms: [
      ['Self-attention', 'Attention in which queries, keys and values all come from the same sequence.'],
      ['Multi-head attention', 'Several attention operations in parallel, each with its own projections.'],
      ['Positional encoding', 'Information added to tokens so the model knows their order.'],
    ],
    formula: { label: 'Scaled dot-product attention', tex: '\\text{Attention}(Q,K,V) = \\text{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right)V' },
    related: ['neural-networks', 'cnn', 'knowledge-graphs'],
    passages: [
      'Self-attention lets each position in a sequence gather information from every other position. Weights are computed from the similarity between queries and keys, then used to average the values.',
      'The dot products are divided by the square root of the key dimension. Without this scaling, large values push the softmax into regions where its gradient is very small.',
      'Transformers process all positions in parallel, unlike recurrent networks. Because attention itself has no sense of order, positional encodings are added to the token representations.',
    ],
  },
  {
    id: 'comprehensions',
    subject: 'Python',
    name: 'List comprehensions',
    aliases: ['list comprehension', 'comprehension', 'comprehensions', 'dict comprehension'],
    definition: 'A compact expression that builds a list by transforming and filtering an iterable.',
    explanation:
      'A comprehension puts the *result* first, followed by the loop and an optional filter: `[expression for item in iterable if condition]`.\n\nIt replaces the pattern of creating an empty list and appending to it. When the logic needs more than one filter or nested loop, a normal `for` loop is easier to read.',
    example:
      '```python\nscores = [42, 78, 91, 55, 67]\n\npassed = [s for s in scores if s >= 60]\n# [78, 91, 67]\n\nlengths = {w: len(w) for w in ["graph", "tree"]}\n# {"graph": 5, "tree": 4}\n```',
    analogy:
      'It is like an order at a counter: “*Sliced* apples, from *that box*, but *only the ripe ones*.” Transformation, source, filter, all in one sentence.',
    takeaways: [
      'Order: expression, loop, condition.',
      'The same syntax builds sets and dictionaries with braces.',
      'Use parentheses for a generator when the full list is not needed.',
    ],
    terms: [
      ['Iterable', 'Any object you can loop over, such as a list, string or file.'],
      ['Predicate', 'The condition that decides whether an item is kept.'],
    ],
    related: ['generators', 'hash-tables'],
    passages: [
      'A list comprehension builds a new list from an iterable in a single expression. It consists of an output expression, one or more for clauses and optional if clauses.',
      'Comprehensions run in their own scope, so the loop variable does not leak into the surrounding code. Dictionary and set comprehensions use the same structure inside braces.',
      'Readability is the main argument for comprehensions. Nested comprehensions with several conditions are usually clearer when rewritten as ordinary loops.',
    ],
  },
  {
    id: 'generators',
    subject: 'Python',
    name: 'Generators',
    aliases: ['generator', 'generators', 'yield', 'lazy', 'iterator'],
    definition: 'Functions that produce values one at a time with yield and remember where they paused.',
    explanation:
      'Calling a generator function does not run its body. It returns an iterator. Each time you ask for a value, the function runs until the next `yield`, hands that value over and **pauses** with its local state intact.\n\nOnly one item exists at a time, so memory stays flat even for very large or infinite sequences.',
    example:
      '```python\ndef read_large(path):\n    with open(path) as f:\n        for line in f:\n            yield line.strip()\n\nfor line in read_large("logs.txt"):\n    if "ERROR" in line:\n        print(line)\n```\n\nThe file could be 50 GB. Only one line is in memory at any moment.',
    analogy:
      'A list is a printed book: every page exists before you start. A generator is a storyteller who gives you **the next line when you ask** and remembers where they stopped.',
    takeaways: [
      '`yield` pauses the function and `return` ends it.',
      'A generator can be consumed only once.',
      'Use one when the data is large, streamed or never-ending.',
    ],
    terms: [
      ['Lazy evaluation', 'Computing a value only at the moment it is needed.'],
      ['Iterator', 'An object that returns its next item each time next() is called.'],
    ],
    related: ['comprehensions', 'decorators'],
    passages: [
      'A generator function contains the yield keyword. Calling it returns an iterator, and the body runs only when a value is requested.',
      'After each yield the function is suspended and its local variables are preserved. Execution resumes from the same point on the next request.',
      'Generators are memory efficient because they compute values lazily. The trade-off is that a generator can be iterated only once and does not support indexing.',
    ],
  },
  {
    id: 'decorators',
    subject: 'Python',
    name: 'Decorators',
    aliases: ['decorator', 'decorators', 'wrapper', 'closure', 'higher-order'],
    definition: 'Functions that take a function and return a new one with added behavior.',
    explanation:
      'Functions are values in Python, so they can be passed in and returned. A decorator uses that to **wrap** a function: it runs something before or after the original without changing its code.\n\nWriting `@timer` above a function is shorthand for `f = timer(f)`.',
    example:
      '```python\nimport functools, time\n\ndef timer(func):\n    @functools.wraps(func)\n    def wrapper(*args, **kwargs):\n        start = time.perf_counter()\n        result = func(*args, **kwargs)\n        print(f"{func.__name__}: {time.perf_counter() - start:.3f}s")\n        return result\n    return wrapper\n\n@timer\ndef train():\n    time.sleep(0.2)\n```',
    analogy:
      'A decorator is gift wrap. The present inside is the same, but now there is something extra on the way in and out. You can wrap **any** present with the same paper.',
    takeaways: [
      '`@d` above `f` means `f = d(f)`.',
      'Use `functools.wraps` to keep the original name and docstring.',
      'Good uses include logging, timing, caching and access checks.',
    ],
    terms: [
      ['Closure', 'A function that remembers variables from the scope that created it.'],
      ['Higher-order function', 'A function that takes or returns another function.'],
    ],
    related: ['generators'],
    passages: [
      'A decorator is a callable that accepts a function and returns a replacement. The at sign syntax applies it at the point of definition.',
      'The inner wrapper function is a closure: it keeps a reference to the original function. Applying functools.wraps copies the original name and documentation to the wrapper.',
      'Decorators separate cross-cutting concerns such as logging, caching and access control from the main logic of a function.',
    ],
  },
  {
    id: 'hash-tables',
    subject: 'Data Structures',
    name: 'Hash tables',
    aliases: ['hash table', 'hash map', 'hashmap', 'hashing', 'collision', 'dictionary', 'dict'],
    definition: 'A structure that uses a hash function to turn a key into an array index, giving constant average-time lookup.',
    explanation:
      'A **hash function** converts a key into a number, and that number (modulo the table size) says which bucket to use. You go straight to the bucket instead of searching.\n\nTwo keys can land in the same bucket. That is a **collision**, handled by chaining (a small list per bucket) or open addressing (try the next free slot). When the table gets too full it is resized.',
    example:
      'Store ages in a table of 8 buckets. If `hash("maya") = 1042`, then $1042 \\bmod 8 = 2$, so Maya’s record goes in bucket 2. Looking her up later repeats the same sum and opens bucket 2 immediately.',
    analogy:
      'It is a coat check. The attendant does not search every coat. Your ticket number says **exactly which hook** to go to. If two coats share a hook, there is a very short look through that hook, not the whole room.',
    takeaways: [
      'Average lookup, insert and delete are O(1). The worst case is O(n).',
      'The load factor decides when to resize.',
      'Keys must be hashable and must not change.',
    ],
    terms: [
      ['Collision', 'Two different keys mapping to the same bucket.'],
      ['Load factor', 'Stored entries divided by the number of buckets.'],
      ['Chaining', 'Keeping a list of entries in each bucket.'],
    ],
    formula: { label: 'Load factor', tex: '\\alpha = \\frac{n}{m}' },
    related: ['trees', 'big-o', 'comprehensions'],
    passages: [
      'A hash table stores key and value pairs in an array of buckets. A hash function maps each key to a bucket, so lookup, insertion and deletion take constant time on average.',
      'A collision occurs when two keys map to the same bucket. Separate chaining keeps a list in each bucket, while open addressing probes for another free slot.',
      'The load factor is the number of entries divided by the number of buckets. When it passes a threshold the table is resized and every key is hashed again.',
    ],
  },
  {
    id: 'trees',
    subject: 'Data Structures',
    name: 'Binary search trees',
    aliases: ['binary search tree', 'bst', 'binary tree', 'tree traversal', 'avl', 'red-black', 'balanced tree'],
    definition: 'A tree in which every left descendant is smaller than its node and every right descendant is larger.',
    explanation:
      'The ordering rule means each comparison lets you discard one side of the tree. In a **balanced** tree that halves the problem every time, so search takes $O(\\log n)$ steps.\n\nInsert already-sorted values and the tree degenerates into a chain with $O(n)$ search. AVL and red-black trees rebalance themselves to prevent this.',
    example:
      'Insert 50, 30, 70, 20, 40. To find 40: compare with 50 (go left), then 30 (go right), then 40. Three comparisons.\n\nAn in-order traversal visits 20, 30, 40, 50, 70, which is sorted order.',
    analogy:
      'Think of guessing a number between 1 and 100 when each reply is “higher” or “lower”. Starting in the middle removes half the range with every guess. A lopsided tree is like starting at 1 and counting up.',
    takeaways: [
      'In-order traversal returns the values in sorted order.',
      'Balance is what guarantees logarithmic time.',
      'Choose a tree over a hash table when you need order or range queries.',
    ],
    terms: [
      ['Height', 'The number of edges on the longest path from root to leaf.'],
      ['In-order traversal', 'Visit the left subtree, then the node, then the right subtree.'],
      ['Balanced tree', 'A tree whose height stays proportional to log n.'],
    ],
    related: ['hash-tables', 'graphs', 'big-o', 'decision-trees'],
    passages: [
      'In a binary search tree, every key in the left subtree is smaller than the node and every key in the right subtree is larger. Search follows a single path from the root.',
      'The cost of each operation is proportional to the height of the tree. A balanced tree has logarithmic height, but inserting sorted data into a plain tree produces a linear chain.',
      'Self-balancing trees such as AVL and red-black trees perform rotations after updates. In-order traversal of any binary search tree visits the keys in ascending order.',
    ],
  },
  {
    id: 'graphs',
    subject: 'Data Structures',
    name: 'Graph traversal',
    aliases: ['graph traversal', 'bfs', 'dfs', 'breadth first', 'breadth-first', 'depth first', 'depth-first', 'adjacency'],
    definition: 'Visiting every reachable vertex of a graph in a systematic order, usually breadth first or depth first.',
    explanation:
      '**Breadth-first search** explores all neighbors before moving further out. It uses a queue and finds the shortest path when every edge costs the same.\n\n**Depth-first search** follows one path as far as it goes, then backtracks. It uses a stack or recursion and suits cycle detection and topological sorting.',
    example:
      '```python\nfrom collections import deque\n\ndef bfs(graph, start):\n    seen, queue = {start}, deque([start])\n    while queue:\n        node = queue.popleft()\n        yield node\n        for nxt in graph[node]:\n            if nxt not in seen:\n                seen.add(nxt)\n                queue.append(nxt)\n```',
    analogy:
      'You have lost your keys. **Breadth first** checks every spot in this room, then the next rooms, then the garden. **Depth first** follows one hunch all the way to the bottom of one bag before trying another.',
    takeaways: [
      'BFS uses a queue and DFS uses a stack.',
      'Both take O(V + E) time with an adjacency list.',
      'Always track visited vertices, or cycles will loop forever.',
    ],
    terms: [
      ['Adjacency list', 'For each vertex, a list of the vertices it connects to.'],
      ['Cycle', 'A path that starts and ends at the same vertex.'],
      ['Topological order', 'An ordering in which every edge points forward.'],
    ],
    related: ['trees', 'search', 'knowledge-graphs'],
    passages: [
      'Breadth-first search visits vertices in order of their distance from the start and uses a queue. In an unweighted graph it finds shortest paths.',
      'Depth-first search follows a path until it can go no further and then backtracks. It can be written with recursion or an explicit stack.',
      'With an adjacency list both traversals take time proportional to the number of vertices plus the number of edges. A visited set prevents infinite loops in graphs with cycles.',
    ],
  },
  {
    id: 'big-o',
    subject: 'Data Structures',
    name: 'Time complexity',
    aliases: ['big o', 'big-o', 'time complexity', 'complexity', 'asymptotic', 'space complexity'],
    definition: 'A description of how an algorithm’s running time grows as its input grows.',
    explanation:
      'Big O keeps only the term that dominates for large inputs and drops constants. An algorithm that takes $3n^2 + 5n + 2$ steps is $O(n^2)$.\n\nIt answers one question: *if the input doubles, what happens to the work?* For $O(\\log n)$ it barely changes. For $O(n)$ it doubles. For $O(n^2)$ it quadruples.',
    example:
      'Finding a name among one million records:\n\n| Method | Growth | Steps (worst case) |\n|---|---|---|\n| Linear search | O(n) | 1,000,000 |\n| Binary search | O(log n) | about 20 |\n| Hash lookup | O(1) average | about 1 |',
    analogy:
      'Reading a book aloud takes twice as long if the book is twice as long: that is **O(n)**. Shaking hands with everyone at a party gets out of control quickly: with 10 people it is 45 handshakes, with 100 it is 4,950. That is **O(n²)**.',
    takeaways: [
      'Drop constants and lower-order terms.',
      'Nested loops over the same input usually mean O(n²).',
      'Halving the problem at each step means O(log n).',
    ],
    terms: [
      ['Worst case', 'The maximum work over all inputs of a given size.'],
      ['Amortised cost', 'The average cost per operation across a long sequence.'],
    ],
    formula: { label: 'Common growth rates', tex: 'O(1) < O(\\log n) < O(n) < O(n\\log n) < O(n^2) < O(2^n)' },
    related: ['hash-tables', 'trees', 'graphs'],
    passages: [
      'Big O notation describes an upper bound on growth. Constant factors and lower-order terms are ignored because they matter less as the input becomes large.',
      'An algorithm that halves its input at every step runs in logarithmic time. A loop inside a loop over the same input typically runs in quadratic time.',
      'Amortised analysis averages the cost of a sequence of operations. Appending to a dynamic array is constant amortised time even though an occasional append triggers a full copy.',
    ],
  },
  {
    id: 'search',
    subject: 'Artificial Intelligence',
    name: 'Heuristic search',
    aliases: ['a*', 'a star', 'heuristic', 'heuristics', 'informed search', 'heuristic search', 'state space'],
    definition: 'Finding a path to a goal by using an estimate of the remaining cost to decide what to explore next.',
    explanation:
      '**A\\*** ranks each candidate by $f(n) = g(n) + h(n)$: the cost so far plus an estimate of the cost still to go. It always expands the most promising one.\n\nIf the estimate never exceeds the true cost, the heuristic is **admissible** and A\\* is guaranteed to find an optimal path.',
    example:
      'On a road map, let $g$ be the distance driven and $h$ the straight-line distance to the destination. Roads are never shorter than a straight line, so $h$ is admissible. A\\* expands towns in the right general direction and ignores most of the map.',
    analogy:
      'You are walking to a tower in an unfamiliar city. **Without a heuristic** you try every street in every direction. **With one** you can see the tower over the rooftops, so you prefer the streets that lead toward it while remembering how far you have come.',
    takeaways: [
      'f = cost so far + estimated cost to go.',
      'An admissible heuristic never overestimates.',
      'With h = 0, A* becomes uniform-cost search.',
    ],
    terms: [
      ['Heuristic', 'An estimate of the cost from a state to the goal.'],
      ['Admissible', 'Never larger than the true remaining cost.'],
      ['Frontier', 'States that have been discovered but not yet expanded.'],
    ],
    formula: { label: 'Evaluation function', tex: 'f(n) = g(n) + h(n)' },
    related: ['graphs', 'knowledge-graphs'],
    passages: [
      'Informed search uses a heuristic to estimate the remaining cost from a state to the goal. A* expands the state with the lowest sum of path cost and heuristic estimate.',
      'A heuristic is admissible if it never overestimates the true cost. With an admissible heuristic, tree-search A* returns an optimal solution.',
      'Better heuristics expand fewer states. If the heuristic is zero everywhere, A* reduces to uniform-cost search and explores in all directions.',
    ],
  },
  {
    id: 'bayes',
    subject: 'Artificial Intelligence',
    name: 'Bayesian reasoning',
    aliases: ['bayes', 'bayesian', 'naive bayes', 'posterior', 'prior', 'conditional probability', 'likelihood'],
    definition: 'Updating the probability of a hypothesis when new evidence arrives.',
    explanation:
      'Start with a **prior**: how likely was this before the evidence? Multiply by the **likelihood**: how well does the hypothesis explain what you saw? Normalise, and you have the **posterior**.\n\nThe most common mistake is ignoring the prior. A rare condition stays unlikely even after a fairly convincing test.',
    example:
      'A disease affects 1 in 100 people. A test catches 90 percent of cases and gives a false alarm 5 percent of the time.\n\n$$P(D\\mid +) = \\frac{0.9\\cdot 0.01}{0.9\\cdot 0.01 + 0.05\\cdot 0.99} \\approx 0.15$$\n\nA positive result means about a **15 percent** chance, not 90.',
    analogy:
      'You hear hooves outside. Zebras explain hooves just as well as horses do. But you live near a riding school, so **horse** was far more likely before you heard a sound. The evidence matters, and so does where you started.',
    takeaways: [
      'Posterior is proportional to likelihood times prior.',
      'Low base rates keep posteriors low.',
      'Today’s posterior becomes tomorrow’s prior.',
    ],
    terms: [
      ['Prior', 'Belief in a hypothesis before seeing the evidence.'],
      ['Likelihood', 'Probability of the evidence if the hypothesis is true.'],
      ['Posterior', 'Updated belief after seeing the evidence.'],
    ],
    formula: { label: 'Bayes’ rule', tex: 'P(H\\mid E) = \\frac{P(E\\mid H)\\,P(H)}{P(E)}' },
    related: ['model-evaluation', 'search'],
    passages: [
      'Bayes’ rule relates the posterior probability of a hypothesis to its prior probability and the likelihood of the evidence. It provides a principled way to revise beliefs.',
      'Base-rate neglect is the error of ignoring the prior. When a condition is rare, most positive results from an imperfect test can be false positives.',
      'Naive Bayes classifiers assume that features are independent given the class. The assumption is rarely true, yet the classifier often performs well, particularly on text.',
    ],
  },
  {
    id: 'knowledge-graphs',
    subject: 'Artificial Intelligence',
    name: 'Knowledge graphs and RAG',
    aliases: ['knowledge graph', 'knowledge graphs', 'rag', 'retrieval augmented', 'retrieval-augmented', 'ontology', 'embedding', 'embeddings'],
    definition: 'Representing facts as linked entities, and retrieving relevant ones to ground a model’s answer.',
    explanation:
      'A **knowledge graph** stores facts as triples: *subject, relation, object*. Following the links shows how ideas depend on one another.\n\n**Retrieval-augmented generation** finds passages relevant to a question first, then asks a language model to answer *using those passages*. The answer can cite its sources, and updating the documents updates the knowledge without retraining.',
    example:
      'Triples such as `(Backpropagation, uses, Chain rule)` and `(Chain rule, part of, Calculus)` let a system work out that someone stuck on backpropagation may need to revise calculus first.',
    analogy:
      'A plain language model answers from memory in a closed-book exam. **RAG** makes it an open-book exam: it looks up the right page first and can show you where the answer came from.',
    takeaways: [
      'Facts are stored as subject, relation and object.',
      'Retrieval quality limits answer quality.',
      'Citations let the reader check the claim.',
    ],
    terms: [
      ['Triple', 'One fact written as subject, relation and object.'],
      ['Embedding', 'A vector that places similar meanings close together.'],
      ['Grounding', 'Tying an answer to retrieved source text.'],
    ],
    related: ['graphs', 'attention', 'search'],
    passages: [
      'A knowledge graph represents facts as triples of subject, relation and object. Reasoning over the links can reveal connections that are never stated directly.',
      'Retrieval-augmented generation selects relevant passages and supplies them to a language model along with the question. Grounding the answer in retrieved text reduces unsupported claims.',
      'Embeddings map text to vectors so that similar meanings are close together. A retriever compares the question vector with stored passage vectors to find relevant material.',
    ],
  },
]

export const conceptById = new Map(CONCEPTS.map((c) => [c.id, c]))
