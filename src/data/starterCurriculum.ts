import { Language, Roadmap } from '../types/learnfast';

const now = Date.now();
const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000).toISOString();
const twoDaysFromNow = new Date(now + 2 * 24 * 60 * 60 * 1000).toISOString();
const fourDaysFromNow = new Date(now + 4 * 24 * 60 * 60 * 1000).toISOString();

export const STARTER_ROADMAPS: Record<Language, Roadmap> = {
  en: {
    id: 'starter-neural-en',
    topic: 'How Neural Networks Learn',
    goal: 'Build clear intuition from everyday analogies to gradient descent',
    minutesPerDay: 15,
    preferredPace: 'steady',
    language: 'en',
    createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    lessons: [
      {
        id: 'nn-l1',
        index: 1,
        title: '01. Neurons, Weights & Decision Signals',
        objectiveSummary:
          'Understand how a single artificial neuron combines weighted inputs to make a prediction.',
        durationMinutes: 8,
        prerequisites: [],
        outcome:
          'Trace how input signals, weights, and bias combine into a single output prediction.',
        completed: true,
        nextReviewAt: twoHoursAgo,
        reviewIntervalDays: 2,
        tiers: {
          'very-simple': {
            objective:
              'Picture an artificial neuron as a tiny judge weighing clues before saying Yes or No.',
            steps: [
              'Imagine deciding whether to bring an umbrella outside. You check two clues: dark clouds and wind.',
              'Each clue has an importance score (weight). Dark clouds matter a lot (+5), while a light breeze matters a little (+1).',
              'You add up the clue scores. If the total beats your personal caution threshold (bias), you grab the umbrella.',
              'A neural network is simply thousands of these tiny clue-weighing judges passing notes to each other.',
            ],
            examples: [
              {
                title: 'Umbrella Decision',
                content:
                  'Dark clouds = Yes (1 × 5 points) + Wind = No (0 × 1 point). Total = 5 points. Since 5 is above your threshold of 3, the neuron fires: Take umbrella.',
              },
              {
                title: 'Movie Night Vote',
                content:
                  'Your friend who shares your taste gets a weight of 4; a random review gets a weight of 1. Higher weight means stronger voice.',
              },
            ],
            commonMistake:
              'Thinking an artificial neuron "thinks" like a human brain cell. In reality, it is just multiplying numbers by importance scores and adding them up.',
            activeCheck: {
              prompt:
                'If "rain on window" has weight 6 and your threshold is 4, does the neuron trigger when rain = 1?',
              hint: 'Multiply 1 × 6 and compare it to 4.',
              sampleAnswer:
                'Yes — 1 × 6 = 6, which is greater than the threshold of 4, so the neuron fires.',
            },
            nextStepSuggestion:
              'Switch to Beginner depth to learn the exact formula, or test yourself with the Quiz panel.',
            diagram: {
              title: 'The Clue-Weighing Judge',
              subtitle: 'How two clues combine to trigger a single decision',
              nodes: [
                {
                  id: 'n1',
                  label: 'Dark Clouds',
                  sublabel: 'Clue = 1 (Present)',
                  detail:
                    'Raw observation entering the neuron as a simple number (1 for yes, 0 for no).',
                  x: 90,
                  y: 80,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'Light Breeze',
                  sublabel: 'Clue = 0 (Absent)',
                  detail:
                    'A weaker clue. Even if present, its small weight limits how much it sways the decision.',
                  x: 90,
                  y: 230,
                  tone: 'neutral',
                },
                {
                  id: 'n3',
                  label: 'Score Adder',
                  sublabel: '(1×5) + (0×1) = 5',
                  detail:
                    'Multiplies each clue by its importance weight and adds a baseline caution offset.',
                  x: 360,
                  y: 155,
                  tone: 'primary',
                },
                {
                  id: 'n4',
                  label: 'Yes / No Gate',
                  sublabel: '5 > 3 → Take Umbrella',
                  detail:
                    'Compares the total score against the threshold. Above threshold outputs Yes.',
                  x: 620,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: '×5 importance' },
                { from: 'n2', to: 'n3', label: '×1 importance' },
                { from: 'n3', to: 'n4', label: 'Total = 5' },
              ],
            },
          },
          beginner: {
            objective:
              'Calculate a single neuron output using inputs (x), weights (w), bias (b), and an activation function.',
            steps: [
              'Every input feature x_i is multiplied by a learnable weight w_i that controls its influence.',
              'All weighted inputs are summed together with a bias term b, which shifts how easily the neuron activates.',
              'The raw sum z passes through an activation function (such as ReLU or Sigmoid) to produce the final output.',
              'During training, the network adjusts w and b—not the input data—to make better predictions.',
            ],
            examples: [
              {
                title: 'Step-by-Step Weighted Sum',
                content:
                  'Inputs x = [2, 3], weights w = [0.5, -0.2], bias b = 0.1.',
                codeOrFormula: 'z = (2 × 0.5) + (3 × -0.2) + 0.1 = 1.0 - 0.6 + 0.1 = 0.5',
              },
              {
                title: 'Applying ReLU Activation',
                content:
                  'ReLU keeps positive values unchanged and turns negative values into zero, preventing negative noise from propagating.',
                codeOrFormula: 'ReLU(0.5) = max(0, 0.5) = 0.5',
              },
            ],
            commonMistake:
              'Forgetting the bias term b. Without bias, if all inputs are zero the output is stuck at zero, limiting what patterns the neuron can separate.',
            activeCheck: {
              prompt:
                'Given x = [4, 1], w = [0.5, -3.0], and b = 0.5, what is z and what is ReLU(z)?',
              hint: 'Compute z = (4 × 0.5) + (1 × -3.0) + 0.5 first, then apply max(0, z).',
              sampleAnswer:
                'z = 2.0 - 3.0 + 0.5 = -0.5. Because z is negative, ReLU(-0.5) = 0.',
            },
            nextStepSuggestion:
              'Move to Intermediate depth to see why non-linear activations are essential across stacked layers.',
            diagram: {
              title: 'Perceptron Signal Pipeline',
              subtitle: 'Linear weighted sum followed by non-linear activation',
              nodes: [
                {
                  id: 'n1',
                  label: 'Inputs (x₁, x₂)',
                  sublabel: 'Feature Vector',
                  detail: 'Numerical measurements describing the example being evaluated.',
                  x: 85,
                  y: 90,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'Bias (b)',
                  sublabel: 'Offset Parameter',
                  detail: 'Shifts the decision boundary away from the origin.',
                  x: 85,
                  y: 230,
                  tone: 'warning',
                },
                {
                  id: 'n3',
                  label: 'Linear Sum (z)',
                  sublabel: 'z = Σ wᵢxᵢ + b',
                  detail: 'Combines weighted inputs and bias into one scalar pre-activation score.',
                  x: 355,
                  y: 155,
                  tone: 'primary',
                },
                {
                  id: 'n4',
                  label: 'Activation f(z)',
                  sublabel: 'ReLU / Sigmoid',
                  detail: 'Introduces non-linearity and bounds or rectifies the output signal.',
                  x: 625,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: '× weights w' },
                { from: 'n2', to: 'n3', label: '+ b' },
                { from: 'n3', to: 'n4', label: 'f(z)' },
              ],
            },
          },
          intermediate: {
            objective:
              'Explain why non-linear activations enable multi-layer networks to represent complex decision boundaries.',
            steps: [
              'A single affine transformation z = Wx + b can only carve a straight hyperplane through feature space.',
              'If you stack 10 layers without non-linear activations, multiplying linear matrices collapses algebraically into one single linear layer.',
              'Non-linearities like ReLU(z) = max(0, z) bend the coordinate space piece-by-piece, allowing deeper layers to compose curves and XOR regions.',
              'Vectorizing across a mini-batch turns individual dot products into a single matrix multiply Z = XWᵀ + b for GPU efficiency.',
            ],
            examples: [
              {
                title: 'Why Linear Stacking Collapses',
                content:
                  'Composing two linear layers without activation yields another linear map:',
                codeOrFormula: 'W₂(W₁x) = (W₂W₁)x = W_combined · x',
              },
              {
                title: 'Batched Forward Pass',
                content:
                  'For 32 samples with 128 features mapped to 64 hidden units, one matrix operation computes all 32 × 64 activations simultaneously.',
                codeOrFormula: 'A = ReLU(X · W + b)  // shape: [32, 64]',
              },
            ],
            commonMistake:
              'Using Sigmoid in deep hidden layers by default. Sigmoid saturates near 0 and 1, causing gradients to shrink exponentially during backpropagation ("vanishing gradients").',
            activeCheck: {
              prompt:
                'Why can a 2-layer network with ReLU solve XOR while a 5-layer network with identity activation f(z) = z cannot?',
              hint: 'Think about what happens when you compose linear functions repeatedly.',
              sampleAnswer:
                'Composing linear functions f(z)=z always reduces to a single linear hyperplane, which cannot separate XOR. ReLU folds the space non-linearly so the second layer can linearly separate the transformed points.',
            },
            nextStepSuggestion:
              'Switch to Advanced depth for universal approximation, Jacobian conditioning, and initialization theory.',
            diagram: {
              title: 'Multi-Layer Non-Linear Folding',
              subtitle: 'How activations prevent algebraic collapse across layers',
              nodes: [
                {
                  id: 'n1',
                  label: 'Input Space X',
                  sublabel: 'Non-separable data',
                  detail: 'Raw coordinates where classes may require curved or XOR boundaries.',
                  x: 85,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'Affine Map W₁X+b₁',
                  sublabel: 'Rotate & Shear',
                  detail: 'Linearly transforms coordinates into hidden directions.',
                  x: 265,
                  y: 85,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'ReLU Fold',
                  sublabel: 'Piecewise Linear Bend',
                  detail: 'Clamps negative half-spaces to zero, introducing geometric creases.',
                  x: 455,
                  y: 220,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'Output Head W₂A+b₂',
                  sublabel: 'Linearly Separable',
                  detail: 'In the folded space, a simple hyperplane now cleanly separates classes.',
                  x: 630,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: 'Linear' },
                { from: 'n2', to: 'n3', label: 'max(0, z)' },
                { from: 'n3', to: 'n4', label: 'Projection' },
              ],
            },
          },
          advanced: {
            objective:
              'Analyze activation variance propagation, dead-ReLU regimes, and He/Xavier initialization trade-offs.',
            steps: [
              'Under standard normal inputs, a layer with fan-in n_in amplifies signal variance by n_in · Var(W) unless weights are scaled carefully.',
              'With ReLU zeroing half the symmetric pre-activation distribution, Var(ReLU(z)) = ½ Var(z). He initialization sets Var(W) = 2 / n_in to preserve forward and backward variance.',
              'If a large negative gradient step pushes all pre-activations below 0 for every training example, ReLU gradients become identically zero ("dead ReLU"), permanently halting updates for that unit.',
              'Modern architectures mitigate dead-zone saturation and internal covariate shift using GELU/SwiGLU smooth gates paired with LayerNorm or RMSNorm.',
            ],
            examples: [
              {
                title: 'He (Kaiming) Variance Condition',
                content:
                  'Ensuring variance invariance across L ReLU layers requires compensating for the factor of 1/2 from rectification:',
                codeOrFormula: '½ · n_in · Var(W) = 1  ⇒  W ~ N(0, 2 / n_in)',
              },
              {
                title: 'GELU Smooth Gating',
                content:
                  'Unlike hard ReLU, GELU weights inputs by their Gaussian CDF probability, retaining small non-zero curvature near zero.',
                codeOrFormula: 'GELU(x) = x · Φ(x)',
              },
            ],
            commonMistake:
              'Applying Xavier/Glorot variance (1/n_in) to deep ReLU networks. Each layer halves variance, shrinking activations by (1/2)^L toward zero in deep stacks.',
            activeCheck: {
              prompt:
                'Suppose a 20-layer ReLU MLP uses Var(W) = 1/n_in instead of 2/n_in without normalization. By roughly what factor does forward activation variance shrink after 20 layers?',
              hint: 'Each layer multiplies variance by 1/2.',
              sampleAnswer:
                'By (1/2)^20 ≈ 9.5 × 10^-7 (nearly one millionth), causing severe signal attenuation and vanishing gradients.',
            },
            nextStepSuggestion:
              'Advance to Lesson 02 (Loss Functions & Measuring Error) or test mastery in the Quiz panel.',
            diagram: {
              title: 'Variance & Gradient Conditioning',
              subtitle: 'Signal preservation across deep non-linear layers',
              nodes: [
                {
                  id: 'n1',
                  label: 'Input Norm',
                  sublabel: 'Var(x) = 1.0',
                  detail: 'Normalized input distribution enters layer l.',
                  x: 85,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'He Init W',
                  sublabel: 'Var(W) = 2 / n_in',
                  detail: 'Doubles pre-activation variance to preemptively offset ReLU truncation.',
                  x: 270,
                  y: 80,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'Half-Wave Rectify',
                  sublabel: 'Var drops by ½',
                  detail: 'Negative half-plane zeros out; dead-ReLU risk rises if learning rate spikes.',
                  x: 455,
                  y: 225,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'Stable Jacobian',
                  sublabel: 'Var(a_l) ≈ 1.0',
                  detail: 'Forward activations and backward gradients stay well-conditioned at depth.',
                  x: 630,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: '×2 gain' },
                { from: 'n2', to: 'n3', label: 'ReLU / GELU' },
                { from: 'n3', to: 'n4', label: 'LayerNorm' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn1-1',
            type: 'multiple-choice',
            question:
              'What happens if you stack 5 neural network layers without any non-linear activation function?',
            options: [
              'The network becomes five times more accurate on curved patterns.',
              'All 5 layers collapse mathematically into a single linear transformation.',
              'The weights automatically reset to zero after each step.',
              'The bias term becomes unnecessary.',
            ],
            correctAnswer:
              'All 5 layers collapse mathematically into a single linear transformation.',
            explanation:
              'Multiplying linear matrices W₅(W₄(...W₁x)) produces a single matrix W_total · x, so depth adds no expressive power without non-linearity.',
            misconceptionNote:
              'Many learners assume "more layers = smarter" automatically. Depth only helps when non-linear activations sit between layers.',
            workedExample: 'If f(x) = 2x and g(x) = 3x, then g(f(x)) = 6x — still a straight line.',
            hint: 'Think about composing two straight-line equations.',
          },
          {
            id: 'q-nn1-2',
            type: 'true-false',
            question:
              'True or False: The bias parameter (b) shifts how easily a neuron activates even when all input features are 0.',
            options: ['True', 'False'],
            correctAnswer: 'True',
            explanation:
              'Because z = Σ wᵢxᵢ + b, when x = 0 the pre-activation equals b, shifting the threshold away from the origin.',
            misconceptionNote:
              'Do not confuse bias in machine learning (a learnable threshold offset) with social or statistical sampling bias.',
            hint: 'Plug x = 0 into z = w·x + b.',
          },
          {
            id: 'q-nn1-3',
            type: 'fill-blank',
            question:
              'Given pre-activation z = -2.4, what is the output of ReLU(z)? (Enter a single number)',
            correctAnswer: '0',
            explanation:
              'ReLU(z) = max(0, z). Since -2.4 is less than 0, ReLU clamps it to 0.',
            misconceptionNote:
              'ReLU does not return absolute value (2.4); it zeroes out all negative inputs.',
            workedExample: 'ReLU(-2.4) = max(0, -2.4) = 0; ReLU(1.8) = 1.8.',
            hint: 'ReLU keeps positives and zeroes negatives.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn1-1',
            lessonId: 'nn-l1',
            lessonTitle: '01. Neurons, Weights & Decision Signals',
            front: 'What is the role of a weight (w) in an artificial neuron?',
            back: 'It scales the importance of an input feature. Positive weights push toward activation; negative weights suppress it.',
            example: 'Dark clouds weight = +5, clear sky weight = -4.',
            bilingualTerm: 'წონა (weight)',
            intervalDays: 1,
            dueAt: twoHoursAgo,
          },
          {
            id: 'fc-nn1-2',
            lessonId: 'nn-l1',
            lessonTitle: '01. Neurons, Weights & Decision Signals',
            front: 'Why do neural networks need non-linear activation functions like ReLU?',
            back: 'Without non-linearity, stacked layers collapse into a single linear equation and cannot learn curved or XOR boundaries.',
            example: 'ReLU(z) = max(0, z)',
            bilingualTerm: 'აქტივაციის ფუნქცია (activation function)',
            intervalDays: 2,
            dueAt: twoHoursAgo,
          },
          {
            id: 'fc-nn1-3',
            lessonId: 'nn-l1',
            lessonTitle: '01. Neurons, Weights & Decision Signals',
            front: 'What does the bias term (b) control?',
            back: 'It shifts the activation threshold independently of the inputs, acting like the intercept in a line equation.',
            example: 'z = w·x + b',
            bilingualTerm: 'წანაცვლება / ბიასი (bias)',
            intervalDays: 4,
            dueAt: twoDaysFromNow,
          },
        ],
      },
      {
        id: 'nn-l2',
        index: 2,
        title: '02. Loss Functions & Measuring Prediction Error',
        objectiveSummary:
          'Quantify how wrong a prediction is so the network knows what to improve.',
        durationMinutes: 10,
        prerequisites: ['01. Neurons, Weights & Decision Signals'],
        outcome:
          'Choose between MSE and Cross-Entropy loss and interpret what a decreasing loss curve means.',
        completed: false,
        nextReviewAt: fourDaysFromNow,
        reviewIntervalDays: 1,
        tiers: {
          beginner: {
            objective:
              'Measure the gap between a model prediction and the true answer using a single loss number.',
            steps: [
              'A loss function scores how far off a prediction is: 0 means exact match, larger values mean bigger mistakes.',
              'For predicting numbers (like house prices), Mean Squared Error (MSE) squares each error so large misses are penalized heavily.',
              'For predicting categories (like cat vs. dog), Cross-Entropy punishes confident wrong predictions steeply.',
              'Learning means adjusting weights to push the average loss as low as possible without memorizing noise.',
            ],
            examples: [
              {
                title: 'Mean Squared Error Example',
                content:
                  'True temperature = 22°C, predicted = 19°C. Error = -3, squared error = 9.',
                codeOrFormula: 'MSE = (1/N) Σ (y_true - y_pred)²',
              },
            ],
            commonMistake:
              'Averaging raw signed errors (+3 and -3) without squaring or taking absolute value — positives and negatives cancel out to 0, hiding huge errors.',
            activeCheck: {
              prompt:
                'If two predictions have errors of +4 and -4, what is their raw average vs. their Mean Squared Error?',
              hint: 'Compute (+4 + -4)/2 vs. (16 + 16)/2.',
              sampleAnswer:
                'Raw average is 0 (misleading!), while MSE is (16 + 16) / 2 = 16.',
            },
            nextStepSuggestion:
              'Try switching to Very Simple or Advanced depth to see this concept at another level.',
            diagram: {
              title: 'Error Feedback Loop',
              subtitle: 'Turning prediction mistakes into a measurable loss score',
              nodes: [
                {
                  id: 'n1',
                  label: 'Prediction ŷ',
                  sublabel: 'Model Output = 19',
                  detail: 'The value produced by the forward pass.',
                  x: 100,
                  y: 90,
                  tone: 'primary',
                },
                {
                  id: 'n2',
                  label: 'Ground Truth y',
                  sublabel: 'Actual Target = 22',
                  detail: 'Known label from the training dataset.',
                  x: 100,
                  y: 225,
                  tone: 'neutral',
                },
                {
                  id: 'n3',
                  label: 'Loss Function',
                  sublabel: '(22 - 19)² = 9.0',
                  detail: 'Measures mistake severity as a smooth, differentiable scalar.',
                  x: 370,
                  y: 155,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'Update Signal',
                  sublabel: 'Lower Loss Next Step',
                  detail: 'Tells gradient descent which direction reduces future error.',
                  x: 620,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: 'ŷ' },
                { from: 'n2', to: 'n3', label: 'y' },
                { from: 'n3', to: 'n4', label: '∇L' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn2-1',
            type: 'multiple-choice',
            question:
              'Why does Mean Squared Error square the difference (y - ŷ)² instead of just adding (y - ŷ)?',
            options: [
              'So positive and negative errors do not cancel each other out, and large errors count more.',
              'Because computers cannot subtract negative numbers.',
              'To make the loss value always equal 1.',
              'To ignore outliers completely.',
            ],
            correctAnswer:
              'So positive and negative errors do not cancel each other out, and large errors count more.',
            explanation:
              'Squaring guarantees non-negative penalties and gives a smooth parabola whose slope guides optimization.',
            misconceptionNote:
              'Squaring actually amplifies outliers rather than ignoring them; MAE (absolute error) is less sensitive to outliers.',
            hint: 'Consider errors of +5 and -5.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn2-1',
            lessonId: 'nn-l2',
            lessonTitle: '02. Loss Functions & Measuring Prediction Error',
            front: 'When should you prefer Cross-Entropy Loss over MSE?',
            back: 'Use Cross-Entropy for classification (probabilities across categories) and MSE for continuous numeric regression.',
            example: 'Spam vs. Not Spam → Cross-Entropy.',
            bilingualTerm: 'დანაკარგის ფუნქცია (loss function)',
            intervalDays: 1,
            dueAt: twoDaysFromNow,
          },
        ],
      },
      {
        id: 'nn-l3',
        index: 3,
        title: '03. Gradient Descent & Backpropagation',
        objectiveSummary:
          'Understand how the network uses slopes and the chain rule to adjust every weight.',
        durationMinutes: 12,
        prerequisites: ['02. Loss Functions & Measuring Prediction Error'],
        outcome:
          'Trace how gradients flow backward and how learning rate controls convergence.',
        completed: false,
        nextReviewAt: null,
        reviewIntervalDays: 1,
        tiers: {
          beginner: {
            objective:
              'Walk downhill on the error landscape by nudging each weight opposite to its slope.',
            steps: [
              'Think of loss as the height of a foggy valley. You want to reach the lowest point.',
              'The gradient tells you which direction slopes uphill; stepping in the opposite direction moves you downhill.',
              'Backpropagation uses the chain rule from calculus to assign blame to every weight from output back to input.',
              'The learning rate (η) sets your step size: too big overshoots the valley, too small crawls slowly.',
            ],
            examples: [
              {
                title: 'Weight Update Rule',
                content:
                  'If weight w = 2.0, gradient dL/dw = +0.8, and learning rate η = 0.1:',
                codeOrFormula: 'w_new = 2.0 - (0.1 × 0.8) = 1.92',
              },
            ],
            commonMistake:
              'Setting the learning rate too high to "train faster." Oversized steps bounce across the valley and can cause loss to explode to infinity.',
            activeCheck: {
              prompt:
                'If the gradient dL/dw is negative (-0.5), should weight w increase or decrease to lower the loss?',
              hint: 'Apply w_new = w - η × (dL/dw) with a negative slope.',
              sampleAnswer:
                'Increase! Subtracting a negative value adds to w: w - η(-0.5) = w + 0.5η.',
            },
            nextStepSuggestion:
              'Explore Lesson 04 or paste your own notes in Notes Lab to build custom practice.',
            diagram: {
              title: 'Backprop & Descent Step',
              subtitle: 'Computing blame backward and stepping downhill',
              nodes: [
                {
                  id: 'n1',
                  label: 'Forward Pass',
                  sublabel: 'Compute Loss L',
                  detail: 'Evaluate current weights on a batch of training examples.',
                  x: 100,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'Chain Rule (Backprop)',
                  sublabel: 'Find ∂L / ∂w',
                  detail: 'Propagates error sensitivity backward layer by layer.',
                  x: 310,
                  y: 90,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'Learning Rate η',
                  sublabel: 'Scale Step Size',
                  detail: 'Controls stability vs. speed of each parameter update.',
                  x: 310,
                  y: 225,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'Updated Weights',
                  sublabel: 'w ← w - η∇L',
                  detail: 'Slightly better weights ready for the next training iteration.',
                  x: 590,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: 'Error L' },
                { from: 'n2', to: 'n4', label: 'Gradient' },
                { from: 'n3', to: 'n4', label: 'Step η' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn3-1',
            type: 'multiple-choice',
            question:
              'What is the most common symptom of a learning rate that is much too large?',
            options: [
              'Loss oscillates wildly or diverges upward instead of decreasing.',
              'Training finishes with 100% accuracy in one step.',
              'The dataset automatically doubles in size.',
              'All weights stay frozen at their initial values.',
            ],
            correctAnswer:
              'Loss oscillates wildly or diverges upward instead of decreasing.',
            explanation:
              'Large steps overshoot the minimum of the loss valley and climb higher up the opposite slope.',
            misconceptionNote:
              'Higher learning rate does not always mean faster convergence; stability bounds how big η can be.',
            hint: 'Imagine taking giant leaps across a narrow canyon.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn3-1',
            lessonId: 'nn-l3',
            lessonTitle: '03. Gradient Descent & Backpropagation',
            front: 'What does Backpropagation actually compute?',
            back: 'Using the chain rule, it computes the gradient of the loss with respect to every weight and bias in the network.',
            example: '∂L / ∂w₁ = (∂L / ∂ŷ) · (∂ŷ / ∂z) · (∂z / ∂w₁)',
            bilingualTerm: 'უკუგავრცელება (backpropagation)',
            intervalDays: 1,
            dueAt: fourDaysFromNow,
          },
        ],
      },
    ],
  },
  ka: {
    id: 'starter-neural-ka',
    topic: 'როგორ სწავლობენ ნეირონული ქსელები',
    goal: 'მარტივი ანალოგიებიდან გრადიენტული დაშვების გააზრებამდე',
    minutesPerDay: 15,
    preferredPace: 'steady',
    language: 'ka',
    createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString(),
    lessons: [
      {
        id: 'nn-l1',
        index: 1,
        title: '01. ნეირონები, წონები და გადაწყვეტილების სიგნალები',
        objectiveSummary:
          'გაიგეთ, როგორ აერთიანებს ხელოვნური ნეირონი შეწონილ მონაცემებს პროგნოზის მისაღებად.',
        durationMinutes: 8,
        prerequisites: [],
        outcome:
          'შეძლებთ გამოთვალოთ, როგორ გარდაიქმნება შემავალი სიგნალები, წონები (weights) და ბიასი (bias) შედეგად.',
        completed: true,
        nextReviewAt: twoHoursAgo,
        reviewIntervalDays: 2,
        tiers: {
          'very-simple': {
            objective:
              'წარმოიდგინეთ ხელოვნური ნეირონი, როგორც პატარა მსაჯი, რომელიც მინიშნებებს წონის, სანამ იტყვის „კი“ ან „არა“.',
            steps: [
              'წარმოიდგინეთ, წყვეტთ წაიღოთ თუ არა ქოლგა გარეთ. ამოწმებთ ორ ნიშანს: მუქ ღრუბლებს და ქარს.',
              'თითოეულ ნიშანს აქვს თავისი მნიშვნელობის ქულა — წონა (weight). მუქი ღრუბლები ძალიან მნიშვნელოვანია (+5), მსუბუქი ნიავი კი ნაკლებად (+1).',
              'აჯამებთ ქულებს. თუ ჯამი გადააჭარბებს თქვენს სიფრთხილის ზღვარს (bias), მიგაქვთ ქოლგა.',
              'ნეირონული ქსელი (neural network) სწორედ ათასობით ასეთი პატარა მსაჯის ერთობლიობაა, რომლებიც ერთმანეთს სიგნალებს გადასცემენ.',
            ],
            examples: [
              {
                title: 'ქოლგის მაგალითი',
                content:
                  'მუქი ღრუბლები = კი (1 × 5 ქულა) + ქარი = არა (0 × 1 ქულა). ჯამი = 5 ქულა. რადგან 5 მეტია 3-ზე (თქვენს ზღვარზე), ნეირონი ირთვება: წაიღე ქოლგა.',
              },
              {
                title: 'ფილმის არჩევა',
                content:
                  'მეგობრის რჩევას, რომელსაც თქვენნაირი გემოვნება აქვს, 4 ქულიანი წონა აქვს, შემთხვევით შეფასებას კი — 1.',
              },
            ],
            commonMistake:
              'არ იფიქროთ, რომ ხელოვნური ნეირონი ადამიანის ტვინივით „აზროვნებს“. სინამდვილეში ის უბრალოდ ამრავლებს რიცხვებს წონებზე და აჯამებს მათ.',
            activeCheck: {
              prompt:
                'თუ „წვიმის წვეთებს ფანჯარაზე“ აქვს წონა 6, ხოლო თქვენი ზღვარია 4, ჩაირთვება თუ არა ნეირონი, როცა წვიმა = 1?',
              hint: 'გაამრავლეთ 1 × 6 და შეადარეთ 4-ს.',
              sampleAnswer:
                'დიახ — 1 × 6 = 6, რაც მეტია 4-ზე, ამიტომ ნეირონი გააქტიურდება.',
            },
            nextStepSuggestion:
              'გადართეთ „დამწყები“ დონეზე ზუსტი ფორმულის სანახავად ან გაიარეთ ქვიზი მარჯვენა პანელში.',
            diagram: {
              title: 'მინიშნებების მსაჯი',
              subtitle: 'როგორ ერთიანდება ორი სიგნალი ერთ გადაწყვეტილებად',
              nodes: [
                {
                  id: 'n1',
                  label: 'მუქი ღრუბლები',
                  sublabel: 'სიგნალი = 1 (არის)',
                  detail: 'ნედლი დაკვირვება, რომელიც შემოდის რიცხვის სახით (1 ან 0).',
                  x: 90,
                  y: 80,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'მსუბუქი ქარი',
                  sublabel: 'სიგნალი = 0 (არ არის)',
                  detail: 'სუსტი მინიშნება — მისი მცირე წონა ზღუდავს გავლენას.',
                  x: 90,
                  y: 230,
                  tone: 'neutral',
                },
                {
                  id: 'n3',
                  label: 'ქულების ჯამი',
                  sublabel: '(1×5) + (0×1) = 5',
                  detail: 'ამრავლებს თითოეულ სიგნალს წონაზე და უმატებს საწყის ზღვარს.',
                  x: 360,
                  y: 155,
                  tone: 'primary',
                },
                {
                  id: 'n4',
                  label: 'გადაწყვეტილება',
                  sublabel: '5 > 3 → ქოლგა',
                  detail: 'ადარებს ჯამს ზღვარს. ზღვარზე მაღალი შედეგი აბრუნებს „კი“-ს.',
                  x: 620,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: '×5 წონა' },
                { from: 'n2', to: 'n3', label: '×1 წონა' },
                { from: 'n3', to: 'n4', label: 'ჯამი = 5' },
              ],
            },
          },
          beginner: {
            objective:
              'გამოთვალეთ ერთი ნეირონის შედეგი შემავალი მონაცემებით (x), წონებით (w), ბიასითა (b) და აქტივაციის ფუნქციით.',
            steps: [
              'თითოეული შემავალი სიდიდე x_i მრავლდება სწავლად წონაზე (weight) w_i, რაც განსაზღვრავს მის გავლენას.',
              'შეწონილი მნიშვნელობები იკრიბება ბიასთან (bias) b, რომელიც ამოძრავებს გააქტიურების ზღვარს.',
              'მიღებული ჯამი z გადის აქტივაციის ფუნქციაში (activation function), მაგალითად ReLU ან Sigmoid.',
              'სწავლის დროს ქსელი ცვლის w-ს და b-ს — და არა შემავალ მონაცემებს — უკეთესი პროგნოზისთვის.',
            ],
            examples: [
              {
                title: 'შეწონილი ჯამის გამოთვლა',
                content:
                  'შემავალი x = [2, 3], წონები w = [0.5, -0.2], ბიასი b = 0.1.',
                codeOrFormula: 'z = (2 × 0.5) + (3 × -0.2) + 0.1 = 1.0 - 0.6 + 0.1 = 0.5',
              },
              {
                title: 'ReLU აქტივაცია',
                content:
                  'ReLU უცვლელად ტოვებს დადებით რიცხვებს და უარყოფითებს ანულებს.',
                codeOrFormula: 'ReLU(0.5) = max(0, 0.5) = 0.5',
              },
            ],
            commonMistake:
              'ბიასის (bias) დავიწყება. ბიასის გარეშე, როცა ყველა შემავალი მონაცემი ნულია, შედეგიც ყოველთვის ნული იქნება, რაც ზღუდავს მოდელის შესაძლებლობას.',
            activeCheck: {
              prompt:
                'მოცემულია x = [4, 1], w = [0.5, -3.0] და b = 0.5. რას უდრის z და ReLU(z)?',
              hint: 'ჯერ გამოთვალეთ z = (4 × 0.5) + (1 × -3.0) + 0.5, შემდეგ გამოიყენეთ max(0, z).',
              sampleAnswer:
                'z = 2.0 - 3.0 + 0.5 = -0.5. რადგან z უარყოფითია, ReLU(-0.5) = 0.',
            },
            nextStepSuggestion:
              'გადადით „საშუალო“ დონეზე, რათა ნახოთ რატომ არის არაწრფივი აქტივაცია აუცილებელი.',
            diagram: {
              title: 'პერცეპტრონის სიგნალის გზა',
              subtitle: 'წრფივი შეწონილი ჯამი და არაწრფივი აქტივაცია',
              nodes: [
                {
                  id: 'n1',
                  label: 'შემავალი (x₁, x₂)',
                  sublabel: 'მახასიათებლები',
                  detail: 'რიცხვითი მონაცემები შესაფასებელი ობიექტის შესახებ.',
                  x: 85,
                  y: 90,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'ბიასი (b)',
                  sublabel: 'ზღვრის წანაცვლება',
                  detail: 'ამოძრავებს გადაწყვეტილების საზღვარს სათავიდან.',
                  x: 85,
                  y: 230,
                  tone: 'warning',
                },
                {
                  id: 'n3',
                  label: 'წრფივი ჯამი (z)',
                  sublabel: 'z = Σ wᵢxᵢ + b',
                  detail: 'აერთიანებს შეწონილ სიგნალებს და ბიასს ერთ ქულაში.',
                  x: 355,
                  y: 155,
                  tone: 'primary',
                },
                {
                  id: 'n4',
                  label: 'აქტივაცია f(z)',
                  sublabel: 'ReLU / Sigmoid',
                  detail: 'შემოაქვს არაწრფივობა და აყალიბებს გამომავალ სიგნალს.',
                  x: 625,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: '× წონები w' },
                { from: 'n2', to: 'n3', label: '+ b' },
                { from: 'n3', to: 'n4', label: 'f(z)' },
              ],
            },
          },
          intermediate: {
            objective:
              'ახსენით, რატომ აძლევს არაწრფივი აქტივაცია მრავალშრიან ქსელებს რთული საზღვრების აგების უნარს.',
            steps: [
              'ერთი აფინური გარდაქმნა z = Wx + b სივრცეში მხოლოდ სწორ ჰიპერსიბრტყეს აგებს.',
              'თუ 10 ფენას დავაწყობთ აქტივაციის გარეშე, მატრიცების გამრავლება ალგებრულად ერთ წრფივ ფენად იკუმშება.',
              'არაწრფივი ფუნქციები, როგორიცაა ReLU(z) = max(0, z), ნაწილ-ნაწილ ღუნავს სივრცეს და ქმნის მრუდ ან XOR საზღვრებს.',
              'მინი-პაკეტებზე (mini-batch) ვექტორიზაცია აერთიანებს გამოთვლებს ერთ მატრიცულ გამრავლებაში Z = XWᵀ + b.',
            ],
            examples: [
              {
                title: 'რატომ იკუმშება წრფივი ფენები',
                content:
                  'ორი წრფივი ფენის კომპოზიცია აქტივაციის გარეშე კვლავ წრფივი რჩება:',
                codeOrFormula: 'W₂(W₁x) = (W₂W₁)x = W_combined · x',
              },
              {
                title: 'პაკეტური გამოთვლა (Batch Forward Pass)',
                content:
                  '32 მაგალითისთვის ერთი მატრიცული ოპერაცია ერთდროულად ითვლის ყველა ნეირონს GPU-ზე.',
                codeOrFormula: 'A = ReLU(X · W + b)  // ზომა: [32, 64]',
              },
            ],
            commonMistake:
              'ღრმა დამალულ ფენებში Sigmoid-ის გამოყენება. Sigmoid 0-თან და 1-თან იჭედება, რაც იწვევს გრადიენტების გაქრობას (vanishing gradients).',
            activeCheck: {
              prompt:
                'რატომ შეუძლია 2-ფენიან ReLU ქსელს XOR ამოცანის ამოხსნა, მაშინ როცა 5-ფენიან წრფივ ქსელს (f(z)=z) არ შეუძლია?',
              hint: 'გაიხსენეთ რას იძლევა წრფივი ფუნქციების კომპოზიცია.',
              sampleAnswer:
                'წრფივი ფუნქციების კომპოზიცია ყოველთვის ერთ სწორ წრფედ/სიბრტყედ იკუმშება. ReLU კი ღუნავს სივრცეს, რის შემდეგაც მეორე ფენა ადვილად ყოფს წერტილებს.',
            },
            nextStepSuggestion:
              'გადართეთ „მაღალი“ დონეზე ინიციალიზაციის და დისპერსიის თეორიისთვის.',
            diagram: {
              title: 'მრავალშრიანი არაწრფივი მოღუნვა',
              subtitle: 'როგორ იცავს აქტივაცია სიღრმეს ალგებრული შეკუმშვისგან',
              nodes: [
                {
                  id: 'n1',
                  label: 'შემავალი სივრცე X',
                  sublabel: 'არაწრფივი მონაცემები',
                  detail: 'საწყისი კოორდინატები, სადაც კლასები სწორი ხაზით არ იყოფა.',
                  x: 85,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'აფინური გარდაქმნა',
                  sublabel: 'W₁X + b₁',
                  detail: 'ატრიალებს და ჭიმავს კოორდინატთა სისტემას.',
                  x: 265,
                  y: 85,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'ReLU ნაკეცი',
                  sublabel: 'ნაწილობრივ წრფივი',
                  detail: 'ანულებს უარყოფით ნახევარსიბრტყეს და ქმნის გეომეტრიულ ნაკეცს.',
                  x: 455,
                  y: 220,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'გამომავალი ფენა',
                  sublabel: 'წრფივად გაყოფადი',
                  detail: 'მოღუნულ სივრცეში უკვე მარტივი ჰიპერსიბრტყე ყოფს კლასებს.',
                  x: 630,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: 'წრფივი' },
                { from: 'n2', to: 'n3', label: 'max(0, z)' },
                { from: 'n3', to: 'n4', label: 'პროექცია' },
              ],
            },
          },
          advanced: {
            objective:
              'გააანალიზეთ სიგნალის დისპერსიის გავრცელება, მკვდარი ReLU რეჟიმები და He/Xavier ინიციალიზაცია.',
            steps: [
              'სტანდარტული ნორმალური შემავალი სიგნალისთვის ფენა n_in შემავალით ამრავლებს დისპერსიას n_in · Var(W)-ზე.',
              'რადგან ReLU ანულებს სიმეტრიული განაწილების ნახევარს, Var(ReLU(z)) = ½ Var(z). He ინიციალიზაცია იყენებს Var(W) = 2 / n_in დისპერსიის შესანარჩუნებლად.',
              'თუ დიდი უარყოფითი ნაბიჯი ყველა მაგალითისთვის z < 0 გახდის, გრადიენტი მუდმივად ნული ხდება („dead ReLU“).',
              'თანამედროვე არქიტექტურები იყენებენ GELU/SwiGLU გლუვ ფუნქციებს და LayerNorm/RMSNorm ნორმალიზაციას.',
            ],
            examples: [
              {
                title: 'He (Kaiming) დისპერსიის პირობა',
                content:
                  'L ფენაზე დისპერსიის შენარჩუნება მოითხოვს ReLU-ს 1/2 ფაქტორის კომპენსაციას:',
                codeOrFormula: '½ · n_in · Var(W) = 1  ⇒  W ~ N(0, 2 / n_in)',
              },
              {
                title: 'GELU გლუვი კარიბჭე',
                content:
                  'GELU წონის სიგნალს გაუსის განაწილების ფუნქციით და ნულის მახლობლად ინარჩუნებს გლუვ წარმოებულს.',
                codeOrFormula: 'GELU(x) = x · Φ(x)',
              },
            ],
            commonMistake:
              'Xavier ინიციალიზაციის (1/n_in) გამოყენება ღრმა ReLU ქსელებში — ყოველი ფენა ანახევრებს დისპერსიას და სიგნალი იკარგება.',
            activeCheck: {
              prompt:
                'თუ 20-ფენიანი ReLU ქსელი იყენებს Var(W) = 1/n_in ნორმალიზაციის გარეშე, დაახლოებით რამდენჯერ შემცირდება დისპერსია ბოლო ფენაში?',
              hint: 'თითოეული ფენა დისპერსიას 1/2-ზე ამრავლებს.',
              sampleAnswer:
                '(1/2)^20 ≈ 9.5 × 10^-7-ჯერ (თითქმის მილიონჯერ), რაც იწვევს სიგნალის ჩაქრობას.',
            },
            nextStepSuggestion:
              'გადადით მეორე გაკვეთილზე ან შეამოწმეთ ცოდნა ქვიზის პანელში.',
            diagram: {
              title: 'დისპერსიისა და გრადიენტის სტაბილურობა',
              subtitle: 'სიგნალის შენარჩუნება ღრმა არაწრფივ ფენებში',
              nodes: [
                {
                  id: 'n1',
                  label: 'შემავალი ნორმა',
                  sublabel: 'Var(x) = 1.0',
                  detail: 'ნორმალიზებული განაწილება შედის l-ურ ფენაში.',
                  x: 85,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'He ინიციალიზაცია',
                  sublabel: 'Var(W) = 2 / n_in',
                  detail: 'აორმაგებს წინასწარ დისპერსიას ReLU-ს კომპენსაციისთვის.',
                  x: 270,
                  y: 80,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'ნახევარტალღური ReLU',
                  sublabel: 'Var მცირდება ½-ით',
                  detail: 'უარყოფითი ნახევარი ნულდება; დიდი η ზრდის dead-ReLU რისკს.',
                  x: 455,
                  y: 225,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'სტაბილური იაკობიანი',
                  sublabel: 'Var(a_l) ≈ 1.0',
                  detail: 'აქტივაციები და გრადიენტები ინარჩუნებენ მასშტაბს.',
                  x: 630,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: '×2 გაძლიერება' },
                { from: 'n2', to: 'n3', label: 'ReLU / GELU' },
                { from: 'n3', to: 'n4', label: 'LayerNorm' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn1-1-ka',
            type: 'multiple-choice',
            question:
              'რა მოხდება, თუ 5 ნეირონულ ფენას დავაწყობთ ყოველგვარი არაწრფივი აქტივაციის გარეშე?',
            options: [
              'ქსელი 5-ჯერ უკეთ ისწავლის მრუდ საზღვრებს.',
              'ხუთივე ფენა მათემატიკურად ერთ წრფივ გარდაქმნად იკუმშება.',
              'წონები ავტომატურად განულდება ყოველ ნაბიჯზე.',
              'ბიასი (bias) აღარ იქნება საჭირო.',
            ],
            correctAnswer:
              'ხუთივე ფენა მათემატიკურად ერთ წრფივ გარდაქმნად იკუმშება.',
            explanation:
              'წრფივი მატრიცების თანმიმდევრული გამრავლება W₅(...W₁x) კვლავ ერთ წრფივ მატრიცას გვაძლევს, ამიტომ არაწრფივობის გარეშე სიღრმე ძალას არ მატებს.',
            misconceptionNote:
              'ხშირად ჰგონიათ, რომ მეტი ფენა ავტომატურად ნიშნავს მეტ ინტელექტს — სინამდვილეში გადამწყვეტია არაწრფივი აქტივაციები.',
            workedExample: 'თუ f(x)=2x და g(x)=3x, მაშინ g(f(x))=6x — კვლავ სწორი ხაზია.',
            hint: 'იფიქრეთ ორი სწორი ხაზის ფუნქციის კომპოზიციაზე.',
          },
          {
            id: 'q-nn1-2-ka',
            type: 'true-false',
            question:
              'მართალია თუ მცდარი: ბიასი (bias) განსაზღვრავს ნეირონის გააქტიურების ზღვარს მაშინაც კი, როცა ყველა შემავალი მონაცემი 0-ია.',
            options: ['მართალია', 'მცდარია'],
            correctAnswer: 'მართალია',
            explanation:
              'ფორმულაში z = Σ wᵢxᵢ + b, როცა x = 0, ჯამი უდრის b-ს, რაც ცვლის გააქტიურების ზღვარს.',
            misconceptionNote:
              'ნუ აურევთ ნეირონის ბიასს (წანაცვლებას) სტატისტიკურ მიკერძოებაში.',
            hint: 'ჩასვით x = 0 ფორმულაში z = w·x + b.',
          },
          {
            id: 'q-nn1-3-ka',
            type: 'fill-blank',
            question: 'თუ წინასწარი ჯამი z = -2.4, რას უდრის ReLU(z)? (შეიყვანეთ რიცხვი)',
            correctAnswer: '0',
            explanation:
              'ReLU(z) = max(0, z). რადგან -2.4 ნაკლებია 0-ზე, ReLU აბრუნებს 0-ს.',
            misconceptionNote:
              'ReLU არ აბრუნებს მოდულს (2.4); ის უარყოფით რიცხვებს ანულებს.',
            workedExample: 'ReLU(-2.4) = 0; ReLU(1.8) = 1.8.',
            hint: 'ReLU უარყოფით რიცხვებს ანულებს.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn1-1-ka',
            lessonId: 'nn-l1',
            lessonTitle: '01. ნეირონები, წონები და გადაწყვეტილების სიგნალები',
            front: 'რა როლს ასრულებს წონა (weight) ხელოვნურ ნეირონში?',
            back: 'ის განსაზღვრავს შემავალი მინიშნების მნიშვნელობას. დადებითი წონა აძლიერებს გააქტიურებას, უარყოფითი — თრგუნავს.',
            example: 'მუქი ღრუბლები = +5, მოწმენდილი ცა = -4.',
            bilingualTerm: 'წონა (weight)',
            intervalDays: 1,
            dueAt: twoHoursAgo,
          },
          {
            id: 'fc-nn1-2-ka',
            lessonId: 'nn-l1',
            lessonTitle: '01. ნეირონები, წონები და გადაწყვეტილების სიგნალები',
            front: 'რატომ სჭირდება ქსელს არაწრფივი აქტივაციის ფუნქცია (activation function)?',
            back: 'მის გარეშე ყველა ფენა ერთ წრფივ განტოლებად იკუმშება და ქსელი ვერ სწავლობს მრუდ საზღვრებს.',
            example: 'ReLU(z) = max(0, z)',
            bilingualTerm: 'აქტივაციის ფუნქცია (activation function)',
            intervalDays: 2,
            dueAt: twoHoursAgo,
          },
        ],
      },
      {
        id: 'nn-l2',
        index: 2,
        title: '02. დანაკარგის ფუნქცია და შეცდომის გაზომვა',
        objectiveSummary:
          'გავზომოთ რამდენად ცდება მოდელი, რათა ქსელმა იცოდეს რა გააუმჯობესოს.',
        durationMinutes: 10,
        prerequisites: ['01. ნეირონები, წონები და გადაწყვეტილების სიგნალები'],
        outcome:
          'შეარჩიოთ MSE და Cross-Entropy დანაკარგის ფუნქციები ამოცანის მიხედვით.',
        completed: false,
        nextReviewAt: fourDaysFromNow,
        reviewIntervalDays: 1,
        tiers: {
          beginner: {
            objective:
              'გაზომეთ სხვაობა მოდელის პროგნოზსა და რეალურ პასუხს შორის ერთი რიცხვით (loss).',
            steps: [
              'დანაკარგის ფუნქცია (loss function) აფასებს შეცდომის ზომას: 0 ნიშნავს ზუსტ დამთხვევას.',
              'რიცხვების პროგნოზირებისას (მაგ. ბინის ფასი) გამოიყენება საშუალო კვადრატული შეცდომა (MSE).',
              'კატეგორიებისთვის (მაგ. კატა თუ ძაღლი) გამოიყენება Cross-Entropy.',
              'სწავლა ნიშნავს წონების ისე შეცვლას, რომ დანაკარგი მაქსიმალურად შემცირდეს.',
            ],
            examples: [
              {
                title: 'MSE მაგალითი',
                content: 'რეალური ტემპერატურა = 22°C, პროგნოზი = 19°C. შეცდომა = -3, კვადრატი = 9.',
                codeOrFormula: 'MSE = (1/N) Σ (y_true - y_pred)²',
              },
            ],
            commonMistake:
              'დადებითი (+3) და უარყოფითი (-3) შეცდომების პირდაპირ შეკრება — ისინი ერთმანეთს აბათილებს და 0-ს იძლევა.',
            activeCheck: {
              prompt:
                'თუ ორი შეცდომაა +4 და -4, რა არის მათი ჩვეულებრივი საშუალო და რა არის MSE?',
              hint: 'შეადარეთ (+4 + -4)/2 და (16 + 16)/2.',
              sampleAnswer: 'ჩვეულებრივი საშუალოა 0 (მატყუარა შედეგი!), MSE კი არის 16.',
            },
            nextStepSuggestion:
              'სცადეთ სხვა სიღრმის არჩევა ან გახსენით „ჩანაწერები“ საკუთარი კონსპექტის დასამუშავებლად.',
            diagram: {
              title: 'შეცდომის უკუკავშირი',
              subtitle: 'პროგნოზის ცდომილების გადაქცევა სასწავლო სიგნალად',
              nodes: [
                {
                  id: 'n1',
                  label: 'პროგნოზი ŷ',
                  sublabel: 'მოდელი = 19',
                  detail: 'წინა ფენებიდან მიღებული პროგნოზი.',
                  x: 100,
                  y: 90,
                  tone: 'primary',
                },
                {
                  id: 'n2',
                  label: 'რეალური პასუხი y',
                  sublabel: 'სამიზნე = 22',
                  detail: 'სასწავლო მონაცემიდან ცნობილი სწორი მნიშვნელობა.',
                  x: 100,
                  y: 225,
                  tone: 'neutral',
                },
                {
                  id: 'n3',
                  label: 'დანაკარგი (Loss)',
                  sublabel: '(22 - 19)² = 9.0',
                  detail: 'ზომავს შეცდომის სიმძიმეს გლუვი რიცხვით.',
                  x: 370,
                  y: 155,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'განახლების სიგნალი',
                  sublabel: 'შეცდომის შემცირება',
                  detail: 'კარნახობს გრადიენტულ დაშვებას საით შეცვალოს წონები.',
                  x: 620,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n3', label: 'ŷ' },
                { from: 'n2', to: 'n3', label: 'y' },
                { from: 'n3', to: 'n4', label: '∇L' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn2-1-ka',
            type: 'multiple-choice',
            question: 'რატომ ავიყვანთ შეცდომას კვადრატში (y - ŷ)² MSE ფორმულაში?',
            options: [
              'რათა დადებითი და უარყოფითი შეცდომები არ გაბათილდეს და დიდი შეცდომა მეტად დაისაჯოს.',
              'რადგან კომპიუტერს უარყოფითი რიცხვების გამოკლება არ შეუძლია.',
              'რათა შედეგი ყოველთვის 1 იყოს.',
              'გამონაკლისების სრული იგნორირებისთვის.',
            ],
            correctAnswer:
              'რათა დადებითი და უარყოფითი შეცდომები არ გაბათილდეს და დიდი შეცდომა მეტად დაისაჯოს.',
            explanation:
              'კვადრატი უზრუნველყოფს დადებით მნიშვნელობებს და გლუვ მრუდს ოპტიმიზაციისთვის.',
            misconceptionNote: 'MSE პირიქით უფრო მგრძნობიარეა დიდი შეცდომების მიმართ.',
            hint: 'დაფიქრდით +5 და -5 შეცდომებზე.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn2-1-ka',
            lessonId: 'nn-l2',
            lessonTitle: '02. დანაკარგის ფუნქცია და შეცდომის გაზომვა',
            front: 'როდის ვიყენებთ Cross-Entropy-ს MSE-ს ნაცვლად?',
            back: 'Cross-Entropy გამოიყენება კლასიფიკაციისთვის (კატეგორიები), ხოლო MSE უწყვეტი რიცხვების რეგრესიისთვის.',
            example: 'სპამი vs არა-სპამი → Cross-Entropy.',
            bilingualTerm: 'დანაკარგის ფუნქცია (loss function)',
            intervalDays: 1,
            dueAt: twoDaysFromNow,
          },
        ],
      },
      {
        id: 'nn-l3',
        index: 3,
        title: '03. გრადიენტული დაშვება და უკუგავრცელება',
        objectiveSummary:
          'როგორ იყენებს ქსელი დახრილობას და ჯაჭვურ წესს წონების გასაუმჯობესებლად.',
        durationMinutes: 12,
        prerequisites: ['02. დანაკარგის ფუნქცია და შეცდომის გაზომვა'],
        outcome:
          'გაიაზრებთ გრადიენტის მიმართულებას და სწავლის სიჩქარის (learning rate) გავლენას.',
        completed: false,
        nextReviewAt: null,
        reviewIntervalDays: 1,
        tiers: {
          beginner: {
            objective:
              'ჩამოდით შეცდომების ხეობაში დახრილობის საპირისპირო მიმართულებით ნაბიჯების გადადგმით.',
            steps: [
              'წარმოიდგინეთ დანაკარგი როგორც ნისლიანი ხეობის სიმაღლე — მიზანია ყველაზე დაბალ წერტილში ჩასვლა.',
              'გრადიენტი (gradient) გვიჩვენებს აღმართის მიმართულებას; მის საპირისპიროდ ნაბიჯი გვაბრუნებს დაღმართში.',
              'უკუგავრცელება (backpropagation) იყენებს ჯაჭვურ წესს თითოეული წონის წვლილის დასათვლელად.',
              'სწავლის სიჩქარე (learning rate η) განსაზღვრავს ნაბიჯის ზომას.',
            ],
            examples: [
              {
                title: 'წონის განახლების ფორმულა',
                content: 'თუ w = 2.0, გრადიენტი dL/dw = +0.8, ხოლო η = 0.1:',
                codeOrFormula: 'w_new = 2.0 - (0.1 × 0.8) = 1.92',
              },
            ],
            commonMistake:
              'ძალიან დიდი სწავლის სიჩქარის (η) დაყენება. დიდი ნაბიჯები ხეობის მეორე მხარეს გადახტება და შეცდომა გაიზრდება.',
            activeCheck: {
              prompt:
                'თუ გრადიენტი dL/dw უარყოფითია (-0.5), წონა w უნდა გაიზარდოს თუ შემცირდეს?',
              hint: 'გამოიყენეთ w_new = w - η × (-0.5).',
              sampleAnswer: 'უნდა გაიზარდოს, რადგან ორი მინუსი პლუსს იძლევა: w + 0.5η.',
            },
            nextStepSuggestion:
              'დაასრულეთ გაკვეთილი ან სცადეთ 5-წუთიანი დღიური გამოწვევა ზედა მენიუდან.',
            diagram: {
              title: 'უკუგავრცელება და ნაბიჯი',
              subtitle: 'შეცდომის განაწილება უკან და წონის განახლება',
              nodes: [
                {
                  id: 'n1',
                  label: 'წინა სვლა',
                  sublabel: 'დანაკარგი L',
                  detail: 'მიმდინარე წონებით პროგნოზის შეფასება.',
                  x: 100,
                  y: 155,
                  tone: 'neutral',
                },
                {
                  id: 'n2',
                  label: 'ჯაჭვური წესი',
                  sublabel: '∂L / ∂w',
                  detail: 'ითვლის თითოეული წონის მგრძნობელობას შეცდომაზე.',
                  x: 310,
                  y: 90,
                  tone: 'primary',
                },
                {
                  id: 'n3',
                  label: 'ნაბიჯი η',
                  sublabel: 'სწავლის სიჩქარე',
                  detail: 'აბალანსებს სიჩქარესა და სტაბილურობას.',
                  x: 310,
                  y: 225,
                  tone: 'warning',
                },
                {
                  id: 'n4',
                  label: 'ახალი წონები',
                  sublabel: 'w ← w - η∇L',
                  detail: 'გაუმჯობესებული წონები შემდეგი იტერაციისთვის.',
                  x: 590,
                  y: 155,
                  tone: 'accent',
                },
              ],
              edges: [
                { from: 'n1', to: 'n2', label: 'შეცდომა L' },
                { from: 'n2', to: 'n4', label: 'გრადიენტი' },
                { from: 'n3', to: 'n4', label: 'ნაბიჯი η' },
              ],
            },
          },
        },
        quizzes: [
          {
            id: 'q-nn3-1-ka',
            type: 'multiple-choice',
            question: 'რა არის ძალიან დიდი სწავლის სიჩქარის (learning rate) მთავარი სიმპტომი?',
            options: [
              'დანაკარგი მკვეთრად ხტუნავს ან იზრდება შემცირების ნაცვლად.',
              'სწავლა სრულდება 100%-იანი სიზუსტით ერთ ნაბიჯში.',
              'მონაცემთა ბაზა ორმაგდება.',
              'წონები უცვლელი რჩება.',
            ],
            correctAnswer: 'დანაკარგი მკვეთრად ხტუნავს ან იზრდება შემცირების ნაცვლად.',
            explanation:
              'დიდი ნაბიჯი გადაახტება მინიმუმს და მოპირდაპირე ფერდობზე უფრო მაღლა ადის.',
            misconceptionNote: 'მეტი სწავლის სიჩქარე ყოველთვის სწრაფ სწავლას არ ნიშნავს.',
            hint: 'წარმოიდგინეთ ძალიან დიდი ნახტომები ვიწრო ხეობაში.',
          },
        ],
        flashcards: [
          {
            id: 'fc-nn3-1-ka',
            lessonId: 'nn-l3',
            lessonTitle: '03. გრადიენტული დაშვება და უკუგავრცელება',
            front: 'რას ითვლის უკუგავრცელება (backpropagation)?',
            back: 'ჯაჭვური წესით ითვლის დანაკარგის გრადიენტს ქსელის ყველა წონისა და ბიასის მიმართ.',
            example: '∂L / ∂w₁ = (∂L / ∂ŷ) · (∂ŷ / ∂z) · (∂z / ∂w₁)',
            bilingualTerm: 'უკუგავრცელება (backpropagation)',
            intervalDays: 1,
            dueAt: fourDaysFromNow,
          },
        ],
      },
    ],
  },
};
