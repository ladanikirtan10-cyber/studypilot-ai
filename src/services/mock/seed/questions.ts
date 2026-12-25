import type { Difficulty, QuestionType, QuizQuestion } from '@/types'
import { conceptById } from './concepts'

type Row = [concept: string, type: QuestionType, difficulty: Difficulty, prompt: string, options: string[] | null, answers: string[], explanation: string]
const TF = ['True', 'False']

const ROWS: Row[] = [
  // Machine Learning
  ['bias-variance', 'mcq', 'easy', 'A model has very low training error and high test error. What is the most likely problem?', ['High variance', 'High bias', 'Too little regularization data', 'A learning rate of zero'], ['High variance'], 'A large gap between training and test error means the model learned noise specific to its training set.'],
  ['bias-variance', 'truefalse', 'medium', 'Collecting more training data is an effective way to fix a model with high bias.', TF, ['False'], 'High bias comes from a model that is too simple. More data reduces variance, not bias.'],
  ['bias-variance', 'blank', 'easy', 'Learning the noise in the training set as if it were signal is called ____.', null, ['overfitting', 'overfit'], 'Overfitting is the usual symptom of high variance.'],
  ['bias-variance', 'mcq', 'hard', 'Expected squared error decomposes into bias squared, variance and which third term?', ['Irreducible noise', 'Learning rate', 'Entropy', 'Margin'], ['Irreducible noise'], 'Noise in the target itself sets a floor that no model can go below.'],
  ['gradient-descent', 'mcq', 'easy', 'In which direction does gradient descent move the parameters?', ['Against the gradient', 'Along the gradient', 'At random', 'Toward zero'], ['Against the gradient'], 'The gradient points toward the steepest increase, so the update subtracts it.'],
  ['gradient-descent', 'mcq', 'medium', 'The training loss is oscillating and slowly growing. What should you try first?', ['Lower the learning rate', 'Raise the learning rate', 'Add more layers', 'Remove the validation set'], ['Lower the learning rate'], 'Oscillation or growth usually means that the steps are overshooting the minimum.'],
  ['gradient-descent', 'short', 'medium', 'What is the small random sample used to estimate the gradient called?', null, ['mini-batch', 'minibatch', 'batch'], 'A mini-batch gives a noisier estimate but makes each update much cheaper.'],
  ['gradient-descent', 'blank', 'hard', 'With f(w) = w², w = 3 and a learning rate of 0.1, the next value of w is ____.', null, ['2.4'], 'The gradient is 2w = 6, so w becomes 3 − 0.1 × 6 = 2.4.'],
  ['regularization', 'mcq', 'medium', 'Which penalty can set weights to exactly zero?', ['L1', 'L2', 'Dropout', 'Early stopping'], ['L1'], 'The L1 penalty produces sparse solutions, so it also selects features.'],
  ['regularization', 'truefalse', 'easy', 'Regularization usually increases bias slightly in order to reduce variance.', TF, ['True'], 'That trade is the whole point: a little more bias for much less variance.'],
  ['regularization', 'short', 'medium', 'Name the technique that randomly disables units during training.', null, ['dropout'], 'Dropout stops units from relying too heavily on one another.'],
  ['decision-trees', 'mcq', 'medium', 'A random forest reduces error mainly by lowering what?', ['Variance', 'Bias', 'The number of classes', 'Irreducible noise'], ['Variance'], 'Averaging many trees that make different mistakes cancels out much of their variance.'],
  ['decision-trees', 'blank', 'easy', 'The reduction in entropy produced by a split is called information ____.', null, ['gain'], 'Trees choose the split with the highest information gain.'],
  ['decision-trees', 'mcq', 'hard', 'A node holds 8 positive and 8 negative examples. What is its entropy in bits?', ['1', '0', '0.5', '2'], ['1'], 'With p = 0.5 for both classes, entropy reaches its two-class maximum of 1 bit.'],
  ['model-evaluation', 'mcq', 'easy', 'Of the items a model flagged as positive, what fraction really were positive?', ['Precision', 'Recall', 'Accuracy', 'Specificity'], ['Precision'], 'Precision looks only at what was flagged. Recall looks at what should have been.'],
  ['model-evaluation', 'truefalse', 'easy', 'Accuracy is a reliable metric when one class makes up 98 percent of the data.', TF, ['False'], 'Always predicting the majority class would score 98 percent and be useless.'],
  ['model-evaluation', 'short', 'hard', 'Precision is 0.5 and recall is 1.0. What is the F1 score, to two decimals?', null, ['0.67', '.67', '0.667', '2/3'], 'F1 = 2 × 0.5 × 1 / 1.5 ≈ 0.67.'],
  // Deep Learning
  ['neural-networks', 'mcq', 'easy', 'Why do neural networks need non-linear activation functions?', ['Otherwise all layers collapse into one linear model', 'To make training deterministic', 'To reduce the size of the dataset', 'To avoid needing a loss function'], ['Otherwise all layers collapse into one linear model'], 'A composition of linear maps is just another linear map.'],
  ['neural-networks', 'short', 'medium', 'What does ReLU output for an input of −3?', null, ['0', 'zero'], 'ReLU returns max(0, x), so every negative input becomes zero.'],
  ['neural-networks', 'blank', 'easy', 'Any layer between the input and the output is called a ____ layer.', null, ['hidden'], 'Hidden layers build the intermediate representations.'],
  ['neural-networks', 'truefalse', 'medium', 'Layers close to the input tend to learn more abstract features than deeper layers.', TF, ['False'], 'It is the reverse: early layers learn simple patterns and later ones combine them.'],
  ['backpropagation', 'mcq', 'easy', 'Which rule from calculus is backpropagation built on?', ['Chain rule', 'Quotient rule', 'L’Hôpital’s rule', 'Mean value theorem'], ['Chain rule'], 'The loss is a composition of layers, so its derivative is a product of local derivatives.'],
  ['backpropagation', 'truefalse', 'medium', 'Backpropagation itself updates the weights of the network.', TF, ['False'], 'Backpropagation computes gradients. The optimizer uses them to update the weights.'],
  ['backpropagation', 'mcq', 'medium', 'What causes vanishing gradients in deep networks?', ['Repeated multiplication by derivatives below one', 'A batch size that is too large', 'Too many training examples', 'Using a test set'], ['Repeated multiplication by derivatives below one'], 'The product of many small factors shrinks toward zero before reaching the early layers.'],
  ['backpropagation', 'short', 'hard', 'For L = (wx − y)² with w = 2, x = 3 and y = 9, what is dL/dw?', null, ['-18', '−18'], '2(wx − y)x = 2 × (6 − 9) × 3 = −18.'],
  ['cnn', 'mcq', 'medium', 'A 28×28 input passes through a 3×3 filter with stride 1 and no padding. What is the output size?', ['26×26', '28×28', '25×25', '30×30'], ['26×26'], 'n − k + 1 = 28 − 3 + 1 = 26.'],
  ['cnn', 'blank', 'easy', 'Taking the largest value in each region to shrink a feature map is called max ____.', null, ['pooling'], 'Pooling cuts computation and adds tolerance to small shifts.'],
  ['cnn', 'truefalse', 'easy', 'A convolutional layer applies the same filter weights at every position.', TF, ['True'], 'Weight sharing is why these layers need so few parameters.'],
  ['attention', 'mcq', 'medium', 'In self-attention, relevance scores come from comparing which two vectors?', ['Query and key', 'Key and value', 'Query and value', 'Value and position'], ['Query and key'], 'Scores from queries and keys become the weights used to average the values.'],
  ['attention', 'mcq', 'hard', 'Why are dot products divided by √dₖ?', ['To keep the softmax out of regions with tiny gradients', 'To make the values sum to one', 'To encode token order', 'To reduce the vocabulary'], ['To keep the softmax out of regions with tiny gradients'], 'Large dot products saturate the softmax, and its gradient almost disappears.'],
  ['attention', 'truefalse', 'medium', 'Attention knows the order of tokens without any extra information.', TF, ['False'], 'Attention treats its input as a set, so positional information has to be added.'],
  // Python
  ['comprehensions', 'mcq', 'easy', 'What does [x * 2 for x in range(3)] produce?', ['[0, 2, 4]', '[2, 4, 6]', '[0, 1, 2]', '[1, 2, 3]'], ['[0, 2, 4]'], 'range(3) yields 0, 1 and 2, and each is doubled.'],
  ['comprehensions', 'short', 'medium', 'How many items are in [n for n in range(10) if n % 3 == 0]?', null, ['4', 'four'], 'The items are 0, 3, 6 and 9.'],
  ['comprehensions', 'truefalse', 'medium', 'In Python 3, the loop variable of a list comprehension stays available after it finishes.', TF, ['False'], 'Comprehensions have their own scope, so the variable does not leak.'],
  ['generators', 'mcq', 'easy', 'Which keyword turns a function into a generator?', ['yield', 'return', 'async', 'lambda'], ['yield'], 'Any function containing yield returns a generator when called.'],
  ['generators', 'truefalse', 'easy', 'A generator can be looped over as many times as you like.', TF, ['False'], 'A generator is exhausted after one pass. Call the function again for a new one.'],
  ['generators', 'blank', 'medium', 'Computing a value only when it is needed is called ____ evaluation.', null, ['lazy'], 'Lazy evaluation keeps memory use flat for large sequences.'],
  ['generators', 'mcq', 'hard', 'What happens when a generator function is first called?', ['It returns an iterator without running the body', 'It runs to the first yield', 'It runs to the end and stores the results', 'It raises StopIteration'], ['It returns an iterator without running the body'], 'The body starts running only on the first request for a value.'],
  ['decorators', 'mcq', 'medium', 'Writing @timer above def f() is the same as which statement?', ['f = timer(f)', 'timer = f(timer)', 'f = timer()', 'timer(f())'], ['f = timer(f)'], 'The decorator receives the function and its return value replaces the name.'],
  ['decorators', 'short', 'hard', 'Which functools helper preserves the wrapped function’s name and docstring?', null, ['wraps', 'functools.wraps'], 'functools.wraps copies the metadata onto the wrapper.'],
  ['decorators', 'blank', 'medium', 'A function that remembers variables from the scope that created it is a ____.', null, ['closure'], 'Decorator wrappers are closures over the original function.'],
  // Data Structures
  ['hash-tables', 'mcq', 'easy', 'What is the average time for a hash table lookup?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], ['O(1)'], 'The hash points straight to the bucket, so the size of the table does not matter on average.'],
  ['hash-tables', 'blank', 'easy', 'Two different keys mapping to the same bucket is called a ____.', null, ['collision', 'hash collision'], 'Collisions are handled with chaining or open addressing.'],
  ['hash-tables', 'short', 'medium', 'A table has 12 entries in 16 buckets. What is its load factor?', null, ['0.75', '.75', '3/4', '75%'], '12 ÷ 16 = 0.75, a common threshold for resizing.'],
  ['trees', 'mcq', 'easy', 'Which traversal of a binary search tree visits the keys in sorted order?', ['In-order', 'Pre-order', 'Post-order', 'Level-order'], ['In-order'], 'Left subtree, node, right subtree gives ascending keys.'],
  ['trees', 'mcq', 'medium', 'Sorted values are inserted one by one into a plain binary search tree. What is the search time?', ['O(n)', 'O(log n)', 'O(1)', 'O(n²)'], ['O(n)'], 'Each value becomes a right child, so the tree is really a linked list.'],
  ['trees', 'truefalse', 'medium', 'A binary search tree is a better choice than a hash table for range queries.', TF, ['True'], 'Trees keep keys in order, so a range can be walked directly.'],
  ['graphs', 'mcq', 'easy', 'Which data structure does breadth-first search use?', ['Queue', 'Stack', 'Heap', 'Hash function'], ['Queue'], 'First in, first out ensures that nearer vertices are visited first.'],
  ['graphs', 'truefalse', 'medium', 'Depth-first search always finds the shortest path in an unweighted graph.', TF, ['False'], 'Breadth-first search does. Depth-first can reach the goal along a longer route.'],
  ['graphs', 'mcq', 'hard', 'What is the running time of BFS with an adjacency list?', ['O(V + E)', 'O(V²)', 'O(E log V)', 'O(V × E)'], ['O(V + E)'], 'Every vertex is dequeued once and every edge is looked at a constant number of times.'],
  ['big-o', 'mcq', 'medium', 'If the input doubles, how much more work does an O(n²) algorithm do?', ['About four times', 'About twice', 'About the same', 'About eight times'], ['About four times'], '(2n)² = 4n².'],
  ['big-o', 'short', 'medium', 'About how many comparisons does binary search need for one million sorted items?', null, ['20', 'twenty', '19', 'about 20'], 'log₂(1,000,000) is just under 20.'],
  ['big-o', 'blank', 'easy', 'Halving the problem at every step gives ____ time.', null, ['logarithmic', 'log', 'O(log n)', 'log n'], 'Binary search is the standard example.'],
  // Artificial Intelligence
  ['search', 'mcq', 'easy', 'In A*, what does h(n) stand for?', ['Estimated cost from n to the goal', 'Cost from the start to n', 'Number of neighbors of n', 'Depth of n'], ['Estimated cost from n to the goal'], 'g is what the path has cost so far, and h is the estimate of what remains.'],
  ['search', 'blank', 'medium', 'A heuristic that never overestimates the true cost is called ____.', null, ['admissible'], 'Admissible heuristics guarantee optimal solutions for tree-search A*.'],
  ['search', 'truefalse', 'hard', 'With h(n) = 0 for every state, A* behaves like uniform-cost search.', TF, ['True'], 'With no estimate, only the path cost g decides the order.'],
  ['bayes', 'mcq', 'medium', 'What is the belief in a hypothesis before seeing the evidence called?', ['Prior', 'Posterior', 'Likelihood', 'Marginal'], ['Prior'], 'The prior is combined with the likelihood to give the posterior.'],
  ['bayes', 'truefalse', 'medium', 'A positive result from a 90 percent sensitive test means a 90 percent chance of having a rare disease.', TF, ['False'], 'That ignores the base rate. For a rare disease most positives can be false alarms.'],
  ['bayes', 'short', 'hard', 'Ignoring the prior when judging evidence is known as base-rate ____.', null, ['neglect', 'fallacy'], 'Base-rate neglect is among the most common reasoning errors.'],
  ['knowledge-graphs', 'mcq', 'easy', 'What are the three parts of a knowledge graph triple?', ['Subject, relation, object', 'Query, key, value', 'Input, weight, output', 'Start, frontier, goal'], ['Subject, relation, object'], 'For example: (Backpropagation, uses, Chain rule).'],
  ['knowledge-graphs', 'mcq', 'medium', 'What is the main benefit of retrieval-augmented generation?', ['Answers are grounded in retrieved text that can be cited', 'It removes the need for a language model', 'It trains the model on every question', 'It makes documents smaller'], ['Answers are grounded in retrieved text that can be cited'], 'The model works from passages the reader can check.'],
  ['knowledge-graphs', 'blank', 'medium', 'A vector that places similar meanings close together is called an ____.', null, ['embedding'], 'Retrievers compare embeddings to find relevant passages.'],
]

export const QUESTION_BANK: (QuizQuestion & { conceptId: string })[] = ROWS.map(([conceptId, type, difficulty, prompt, options, answers, explanation], i) => {
  const c = conceptById.get(conceptId)!
  return { id: `q${i + 1}`, conceptId, type, subject: c.subject, topic: c.name, difficulty, prompt, options: options ?? undefined, answers, explanation }
})
