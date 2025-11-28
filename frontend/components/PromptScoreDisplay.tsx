'use client';

import React, { useState, useEffect } from 'react';
import { Prompt } from '@/lib/store';
import { Card } from './Card';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface PromptScoreDisplayProps {
  prompt: Prompt | null;
  onFavoriteChange?: () => void;
}

type ScoreCriterion = 'clarity' | 'objective' | 'specificity' | 'structure' | 'context' | 'constraints' | 'task_breakdown' | 'completeness';

interface ScoreDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  criterion: ScoreCriterion;
  score: number;
  prompt: string;
}

const scoreExplanations: Record<ScoreCriterion, {
  title: string;
  description: string;
  maxScoreRequirements: string[];
  scoringBreakdown: (score: number) => string;
}> = {
  clarity: {
    title: 'Clarity',
    description: 'Measures sentence structure, readability, and absence of jargon or vague language.',
    maxScoreRequirements: [
      'Sentence length between 5-30 words',
      'No unclear patterns (maybe, possibly, might, unclear)',
      'Clear, direct language',
      'Active voice preferred'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Excellent clarity! Your sentences are well-structured and easy to understand.';
      if (score >= 7) return 'Good clarity, but some sentences could be shorter or clearer.';
      if (score >= 5) return 'Moderate clarity. Consider breaking up long sentences or removing vague language.';
      return 'Low clarity. Focus on shorter sentences and removing words like "maybe" or "possibly".';
    }
  },
  objective: {
    title: 'Objective',
    description: 'Evaluates if the prompt has clear, measurable goals with action verbs and explains the "why".',
    maxScoreRequirements: [
      'Start with action verb (write, create, generate, analyze, etc.)',
      'Include measurable numbers (e.g., "300 words", "5 examples")',
      'Explain the purpose ("to increase CTR by 15%")',
      'Use frameworks like RGIO (Role-Goal-Input-Output)'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Excellent objective! Clear action verb, measurable goals, and strong reasoning.';
      if (score >= 7) return 'Good objective with some measurable elements. Add more specific numbers or explain the "why".';
      if (score >= 5) return 'Basic objective present. Add action verbs upfront and quantifiable metrics.';
      return 'Weak objective. Start with a clear action verb and add measurable, specific goals.';
    }
  },
  specificity: {
    title: 'Specificity',
    description: 'Checks for specific formats, examples, metrics, and avoids vague terms.',
    maxScoreRequirements: [
      'Use specific keywords: "format", "example", "detail", "metric", "exact"',
      'Include concrete requirements',
      'Avoid vague terms: "something", "anything", "stuff", "etc."',
      'Request specific output formats or structures'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Highly specific! Clear formats and concrete requirements throughout.';
      if (score >= 7) return 'Good specificity. Add more specific format requirements or examples.';
      if (score >= 5) return 'Moderate specificity. Replace vague terms with concrete requests.';
      return 'Too vague. Add specific formats, numbers, and examples. Remove words like "something" or "etc."';
    }
  },
  structure: {
    title: 'Structure',
    description: 'Evaluates logical organization with bullets, numbers, and flow markers.',
    maxScoreRequirements: [
      'Use bullet points or numbered lists',
      'Include flow markers (first, second, then, finally)',
      'Organize into clear sections (3+ lines)',
      'Logical progression of ideas'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Excellent structure! Well-organized with bullets and clear flow.';
      if (score >= 7) return 'Good structure. Add more bullets or flow markers for clarity.';
      if (score >= 5) return 'Basic structure. Consider using bullet points and sequential markers.';
      return 'Poor structure. Break into sections with bullets and add words like "first", "then", "finally".';
    }
  },
  context: {
    title: 'Context (Constraint Quality)',
    description: 'Evaluates constraint quality: failure modes, explicit language, structure, and specificity.',
    maxScoreRequirements: [
      'Use failure mode prevention: "don\'t", "never", "avoid", "exclude" (4+ instances)',
      'Use strict language: "must", "exactly", "precisely", "required" (4+ instances)',
      'Organize constraints as bulleted lists (5+ bullets)',
      'Keep 3-7 essential constraints (optimal)',
      'Include concrete, measurable constraints',
      'Avoid vague terms like "concise" or "appropriate"'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Perfect constraints! Strong failure mode prevention, explicit language, and well-structured.';
      if (score >= 7) return 'Good constraints. Add more "must/never" language or organize as bullets.';
      if (score >= 5) return 'Basic constraints. Add explicit failure modes (what NOT to do) and use stricter language.';
      return 'Weak constraints. Add bulleted constraints with "must", "never", "avoid". Specify 3-7 clear limitations.';
    }
  },
  constraints: {
    title: 'Constraints',
    description: 'Checks for defined limitations, rules, and boundaries.',
    maxScoreRequirements: [
      'Use constraint keywords: "don\'t", "must", "cannot", "avoid", "limit"',
      'Include 3+ explicit constraints',
      'Define what NOT to do',
      'Set clear boundaries (length, format, content limits)'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Excellent constraints! Multiple clear limitations defined.';
      if (score >= 7) return 'Good constraints. Add 1-2 more specific limitations.';
      if (score >= 5) return 'Some constraints present. Define more boundaries and limitations.';
      return 'Few or no constraints. Add clear limitations using "must", "don\'t", "avoid", "limit".';
    }
  },
  task_breakdown: {
    title: 'Task Breakdown',
    description: 'Evaluates if complex tasks are broken into sequential steps with consistency.',
    maxScoreRequirements: [
      'State number of steps explicitly ("3 steps", "5 phases")',
      'Provide matching numbered/bulleted structure',
      'Use sequential words: "first", "second", "then", "next", "finally"',
      'Match stated count with actual structure'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Perfect task breakdown! Stated steps match actual structure perfectly.';
      if (score >= 7) return 'Good breakdown. Ensure stated step count matches your actual structure.';
      if (score >= 5) return 'Basic breakdown. Add numbered steps or use "first", "then", "finally".';
      return 'No clear breakdown. Break complex tasks into numbered steps (e.g., "1. First...", "2. Then...").';
    }
  },
  completeness: {
    title: 'Completeness',
    description: 'Checks if all necessary aspects are covered: input, output, process, goal, format.',
    maxScoreRequirements: [
      'Specify input format or data source',
      'Define output format clearly',
      'Explain the process or methodology',
      'State the goal or purpose',
      'Include edge cases to handle',
      'Define success criteria'
    ],
    scoringBreakdown: (score) => {
      if (score >= 9) return 'Highly complete! All aspects covered including edge cases.';
      if (score >= 7) return 'Good completeness. Add edge cases or success criteria.';
      if (score >= 5) return 'Moderate completeness. Specify input format, output format, and edge cases.';
      return 'Incomplete. Add: input format, output format, process details, and edge cases to handle.';
    }
  }
};

// Helper function to check which requirements are met
const checkRequirementsMet = (criterion: ScoreCriterion, prompt: string, score: number): boolean[] => {
  const promptLower = prompt.toLowerCase();
  
  switch(criterion) {
    case 'clarity': {
      return [
        score >= 7,  // Sentence length check
        !/(maybe|possibly|might|unclear)/.test(promptLower), // No unclear patterns
        score >= 8,  // Clear, direct language
        score >= 8   // Active voice
      ];
    }
      
    case 'objective': {
      const actionVerbs = ['write', 'create', 'generate', 'produce', 'develop', 'design', 'analyze', 'compare', 'evaluate', 'summarize', 'explain', 'describe', 'list', 'identify', 'outline', 'draft', 'compose', 'build'];
      const hasActionVerb = actionVerbs.some(verb => promptLower.includes(verb));
      const hasNumbers = /\d+\s*(words?|examples?|items?|points?|steps?)/.test(promptLower);
      const hasWhy = /(because|in order to|so that|to help|to ensure|purpose|goal|increase|reduce)/.test(promptLower);
      const hasFramework = /(role:|goal:|input:|output:|context:|objective:)/.test(promptLower);
      return [hasActionVerb, hasNumbers, hasWhy, hasFramework];
    }
      
    case 'specificity': {
      const hasSpecificKeywords = /(specific|format|example|detail|metric|exact)/i.test(prompt);
      const hasConcrete = /\d+/.test(prompt);
      const noVague = !/(something|anything|stuff|etc\.)/i.test(prompt);
      const hasFormat = /(format:|style:|tone:)/i.test(promptLower);
      return [hasSpecificKeywords, hasConcrete, noVague, hasFormat];
    }
      
    case 'structure': {
      const lines = prompt.split('\n');
      const hasBullets = lines.some(line => /^\s*[-*•]/.test(line) || /^\d+\./.test(line));
      const hasFlowMarkers = /(first|second|then|finally|next)/i.test(prompt);
      const hasMultipleSections = lines.length >= 3;
      const wellOrganized = score >= 8;
      return [hasBullets, hasFlowMarkers, hasMultipleSections, wellOrganized];
    }
      
    case 'context': {
      const failureModes = (promptLower.match(/(don't|do not|never|avoid|exclude|must not|shouldn't|without|refrain from)/g) || []).length;
      const strictLanguage = (promptLower.match(/(must|exactly|precisely|required|mandatory|always|only|strictly)/g) || []).length;
      const bulletLines = prompt.split('\n').filter(line => /^\s*[-*•]/.test(line) || /^\d+\./.test(line)).length;
      const constraintCount = (promptLower.match(/(must|don't|never|avoid|should|required|limit|maximum|minimum)/g) || []).length;
      const hasConcrete = /\d+\s*(words?|characters?|items?)/.test(promptLower) || /(format:|style:|tone:)/.test(promptLower);
      const noVague = !/(concise|good|nice|appropriate|suitable)/.test(promptLower);
      return [
        failureModes >= 4,
        strictLanguage >= 4,
        bulletLines >= 5,
        constraintCount >= 3 && constraintCount <= 7,
        hasConcrete,
        noVague
      ];
    }
      
    case 'constraints': {
      const hasConstraintKeywords = /(don't|must|cannot|avoid|limit)/i.test(prompt);
      const constraintMatches = (promptLower.match(/(don't|must|cannot|avoid|limit|never|exclude)/g) || []).length;
      const definesWhatNotToDo = /(don't|never|avoid|exclude)/i.test(prompt);
      const hasBoundaries = /\d+\s*(words?|characters?|items?|maximum|minimum)/.test(promptLower);
      return [hasConstraintKeywords, constraintMatches >= 3, definesWhatNotToDo, hasBoundaries];
    }
      
    case 'task_breakdown': {
      const statesSteps = /(\d+|two|three|four|five)\s*(steps?|phases?|parts?)/i.test(prompt);
      const hasNumberedStructure = /^\s*\d+\./m.test(prompt);
      const hasSequentialWords = /(first|second|then|next|finally)/i.test(prompt);
      const consistent = score >= 8;
      return [statesSteps, hasNumberedStructure, hasSequentialWords, consistent];
    }
      
    case 'completeness': {
      const hasInput = /input:/i.test(prompt);
      const hasOutput = /output:/i.test(prompt);
      const hasProcess = /(process:|methodology:|steps?:)/i.test(prompt) || /\d+\.\s/m.test(prompt);
      const hasGoal = /(goal:|purpose:|objective:)/i.test(prompt);
      const hasEdgeCases = /edge\s*cases?/i.test(prompt);
      const hasSuccessCriteria = /(success|criteria|benchmark|target)/i.test(prompt);
      return [hasInput, hasOutput, hasProcess, hasGoal, hasEdgeCases, hasSuccessCriteria];
    }
      
    default:
      return scoreExplanations[criterion].maxScoreRequirements.map(() => false);
  }
};

const ScoreDetailModal: React.FC<ScoreDetailModalProps> = ({ isOpen, onClose, criterion, score, prompt }) => {
  if (!isOpen) return null;

  const detail = scoreExplanations[criterion];
  const scorePercentage = (score / 10) * 100;
  const requirementsMet = checkRequirementsMet(criterion, prompt, score);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" />
        
        <div 
          className="relative bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                {detail.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {detail.description}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Current Score */}
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="text-lg font-semibold text-gray-900 dark:text-white">Your Score</span>
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {score.toFixed(1)}/10
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="h-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                style={{ width: `${scorePercentage}%` }}
              />
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-300 mt-3">
              {detail.scoringBreakdown(score)}
            </p>
          </div>

          {/* Score Breakdown with dynamic checkmarks */}
          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Score Breakdown
            </h4>
            <ul className="space-y-2">
              {detail.maxScoreRequirements.map((req, index) => {
                const isMet = requirementsMet[index];
                return (
                  <li key={index} className="flex items-start gap-2">
                    <svg 
                      className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                        isMet 
                          ? 'text-green-500' 
                          : 'text-gray-400 dark:text-gray-600'
                      }`} 
                      fill="currentColor" 
                      viewBox="0 0 20 20"
                    >
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className={`text-sm ${
                      isMet 
                        ? 'text-gray-700 dark:text-gray-300 font-medium' 
                        : 'text-gray-500 dark:text-gray-500'
                    }`}>
                      {req}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* What You're Missing */}
          {score < 10 && (
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <h4 className="text-sm font-semibold text-yellow-900 dark:text-yellow-200 mb-2">
                ⚡ Quick Wins to Improve
              </h4>
              <p className="text-sm text-yellow-800 dark:text-yellow-300">
                Missing {(10 - score).toFixed(1)} points. Review the checklist above and ensure your prompt includes these elements.
              </p>
            </div>
          )}

          {/* Close Button */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              Got it!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ScoreBar: React.FC<{ 
  label: string; 
  score: number; 
  weight?: string;
  criterion: ScoreCriterion;
  onClick: () => void;
}> = ({ label, score, weight, onClick }) => {
  const percentage = (score / 10) * 100;
  const getColor = (score: number) => {
    if (score >= 8) return 'bg-green-500';
    if (score >= 6) return 'bg-yellow-500';
    if (score >= 4) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div 
      className="mb-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 p-2 -m-2 rounded-lg transition-colors"
      onClick={onClick}
    >
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
          {label} {weight && <span className="text-xs text-gray-500">({weight})</span>}
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
        <span className="text-sm font-bold text-gray-900 dark:text-white">
          {score.toFixed(1)}/10
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full transition-all duration-500 ${getColor(score)}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export const PromptScoreDisplay: React.FC<PromptScoreDisplayProps> = ({ prompt, onFavoriteChange }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCriterion, setSelectedCriterion] = useState<ScoreCriterion>('clarity');
  const [isFavorite, setIsFavorite] = useState(false);
  const [isCheckingFavorite, setIsCheckingFavorite] = useState(false);

  useEffect(() => {
    if (prompt?.id) {
      checkIfFavorite();
    }
  }, [prompt?.id]);

  const checkIfFavorite = async () => {
    if (!prompt?.id) return;
    try {
      const result = await api.checkFavorite(prompt.id);
      setIsFavorite(result.is_favorite);
    } catch (error) {
      console.error('Error checking favorite:', error);
    }
  };

  const handleToggleFavorite = async () => {
    if (!prompt?.id) return;
    setIsCheckingFavorite(true);

    try {
      if (isFavorite) {
        await api.removeFavorite(prompt.id);
        setIsFavorite(false);
        toast.success('Removed from favorites');
      } else {
        await api.addFavorite(prompt.id);
        setIsFavorite(true);
        toast.success('Added to favorites');
      }
      if (onFavoriteChange) {
        onFavoriteChange();
      }
    } catch (error: any) {
      console.error('Favorite error:', error);
      if (error.response?.status === 429) {
        toast.error(error.response?.data?.detail || 'Favorites limit reached. Upgrade your plan!');
      } else {
        toast.error('Failed to update favorite');
      }
    } finally {
      setIsCheckingFavorite(false);
    }
  };

  const handleScoreClick = (criterion: ScoreCriterion) => {
    setSelectedCriterion(criterion);
    setModalOpen(true);
  };

  if (!prompt) {
    return (
      <Card className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500 dark:text-gray-400">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <p className="mt-2 text-sm">
            Submit a prompt to see your analysis
          </p>
        </div>
      </Card>
    );
  }

  const getTotalScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    if (score >= 40) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400';
  };

  const weights = {
    clarity: '20%',
    objective: '15%',
    specificity: '15%',
    structure: '12%',
    context: '12%',
    constraints: '10%',
    task_breakdown: '8%',
    completeness: '8%',
  };

  return (
    <>
      <Card title="Analysis Results">
        <div className="space-y-6">
          {/* Total Score */}
          <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl relative">
            <button
              onClick={handleToggleFavorite}
              disabled={isCheckingFavorite}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/50 dark:hover:bg-gray-700/50 transition-colors disabled:opacity-50"
              title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <svg
                className={`w-6 h-6 ${
                  isFavorite 
                    ? 'fill-yellow-400 stroke-yellow-500' 
                    : 'fill-none stroke-gray-400 dark:stroke-gray-500'
                }`}
                viewBox="0 0 24 24"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
            </button>
            <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
              Total Score
            </h3>
            <div className={`text-5xl font-bold ${getTotalScoreColor(prompt.total_score * 10)}`}>
              {(prompt.total_score * 10).toFixed(1)}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              out of 100
            </p>
          </div>

          {/* Individual Scores */}
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              Score Breakdown
              <span className="text-xs text-gray-500 font-normal">(Click any score for details)</span>
            </h4>
            <div className="space-y-2">
              <ScoreBar label="Clarity" score={prompt.scores.clarity} weight={weights.clarity} criterion="clarity" onClick={() => handleScoreClick('clarity')} />
              <ScoreBar label="Objective" score={prompt.scores.objective} weight={weights.objective} criterion="objective" onClick={() => handleScoreClick('objective')} />
              <ScoreBar label="Specificity" score={prompt.scores.specificity} weight={weights.specificity} criterion="specificity" onClick={() => handleScoreClick('specificity')} />
              <ScoreBar label="Structure" score={prompt.scores.structure} weight={weights.structure} criterion="structure" onClick={() => handleScoreClick('structure')} />
              <ScoreBar label="Context" score={prompt.scores.context} weight={weights.context} criterion="context" onClick={() => handleScoreClick('context')} />
              <ScoreBar label="Constraints" score={prompt.scores.constraints} weight={weights.constraints} criterion="constraints" onClick={() => handleScoreClick('constraints')} />
              <ScoreBar label="Task Breakdown" score={prompt.scores.task_breakdown} weight={weights.task_breakdown} criterion="task_breakdown" onClick={() => handleScoreClick('task_breakdown')} />
              <ScoreBar label="Completeness" score={prompt.scores.completeness} weight={weights.completeness} criterion="completeness" onClick={() => handleScoreClick('completeness')} />
            </div>
          </div>

          {/* Suggestions */}
          {prompt.suggestions && prompt.suggestions.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3">
                Improvement Suggestions
              </h4>
              <div className="space-y-2">
                {prompt.suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="flex gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
                  >
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </span>
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prompt Content */}
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
              Your Prompt
            </h4>
            <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {prompt.content}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Score Detail Modal */}
      <ScoreDetailModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        criterion={selectedCriterion}
        score={prompt.scores[selectedCriterion]}
        prompt={prompt.content}
      />
    </>
  );
};

