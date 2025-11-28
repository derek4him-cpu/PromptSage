from typing import Dict, List, Tuple
import re

class PromptScoringEngine:
    """
    Deterministic scoring engine for AI prompts.
    Weights sum to 100%.
    """
    
    WEIGHTS = {
        "clarity": 0.20,
        "objective": 0.15,
        "specificity": 0.15,
        "structure": 0.12,
        "context": 0.12,
        "constraints": 0.10,
        "task_breakdown": 0.08,
        "completeness": 0.08,
    }
    
    @staticmethod
    def analyze(prompt: str) -> Tuple[Dict[str, float], float, List[str]]:
        """
        Analyze prompt and return scores, total, and suggestions.
        """
        engine = PromptScoringEngine()
        
        scores = {
            "clarity": engine._score_clarity(prompt),
            "objective": engine._score_objective(prompt),
            "specificity": engine._score_specificity(prompt),
            "structure": engine._score_structure(prompt),
            "context": engine._score_context(prompt),
            "constraints": engine._score_constraints(prompt),
            "task_breakdown": engine._score_task_breakdown(prompt),
            "completeness": engine._score_completeness(prompt),
        }
        
        total_score = sum(scores[key] * PromptScoringEngine.WEIGHTS[key] for key in scores)
        suggestions = engine._generate_suggestions(scores, prompt)
        
        return scores, round(total_score, 2), suggestions
    
    @staticmethod
    def _score_clarity(prompt: str) -> float:
        """
        Score clarity: 0-10
        Metrics: sentence structure, jargon, length of sentences
        """
        if len(prompt) < 20:
            return 3.0
        
        sentences = [s.strip() for s in prompt.split('.') if s.strip()]
        if not sentences:
            return 2.0
        
        avg_length = sum(len(s.split()) for s in sentences) / len(sentences)
        
        score = 10.0
        if avg_length > 30:  # Too long sentences
            score -= 3.0
        if avg_length < 5:   # Too short
            score -= 2.0
        
        # Check for unclear patterns
        unclear_patterns = ["maybe", "possibly", "might", "unclear"]
        unclear_count = sum(prompt.lower().count(p) for p in unclear_patterns)
        score -= unclear_count * 0.5
        
        return max(1.0, min(10.0, score))
    
    @staticmethod
    def _score_objective(prompt: str) -> float:
        """
        Score objective clarity: 0-10
        Based on best practices: explicit, measurable, action-oriented, contextual
        """
        score = 0.0
        prompt_lower = prompt.lower()
        
        # 1. Explicit & Measurable (0-3 points)
        # Check for specific numbers, formats, and measurable outcomes
        measurable_patterns = [
            r'\d+\s*words?',           # "500 words"
            r'\d+\s*pages?',           # "3 pages"
            r'\d+\s*(?:items?|examples?|alternatives?|variations?)',  # "5 examples"
            r'\d+\s*(?:bullets?|points?|sections?)',  # "3 bullet points"
            r'between\s+\d+\s*(?:and|to)\s*\d+',  # "between 100 and 200"
            r'(?:at least|minimum|maximum|exactly)\s+\d+',  # "at least 5"
        ]
        
        measurable_keywords = [
            "specific", "exactly", "precisely", "measured", "quantifiable",
            "format:", "structure:", "length:", "number of", "count of"
        ]
        
        # Count measurable patterns
        measurable_count = sum(1 for pattern in measurable_patterns if re.search(pattern, prompt_lower))
        measurable_count += sum(1 for keyword in measurable_keywords if keyword in prompt_lower)
        
        # Check for vague terms (penalty)
        vague_terms = ["helpful", "good", "nice", "better", "useful", "appropriate"]
        vague_count = sum(1 for term in vague_terms if term in prompt_lower)
        
        if measurable_count >= 3:
            score += 3.0  # Highly explicit and measurable
        elif measurable_count >= 2:
            score += 2.5
        elif measurable_count >= 1:
            score += 2.0
        else:
            score += 1.0
        
        # Penalty for vague terms
        score -= (vague_count * 0.3)
        
        # 2. Action Verbs Upfront (0-2.5 points)
        # Check if prompt starts with clear action verbs
        action_verbs = [
            "write", "create", "generate", "produce", "develop", "design",
            "analyze", "compare", "evaluate", "summarize", "explain", "describe",
            "list", "identify", "outline", "draft", "compose", "build",
            "construct", "formulate", "calculate", "determine", "provide"
        ]
        
        # Check first 100 characters for action verbs
        prompt_start = prompt_lower[:100]
        action_verb_found = False
        action_verb_position = 999
        
        for verb in action_verbs:
            # Look for verb at word boundaries
            match = re.search(r'\b' + verb + r'\b', prompt_start)
            if match:
                action_verb_found = True
                action_verb_position = min(action_verb_position, match.start())
        
        if action_verb_found:
            if action_verb_position < 20:  # Very early in prompt
                score += 2.5
            elif action_verb_position < 50:  # Reasonably early
                score += 2.0
            else:  # Present but not upfront
                score += 1.5
        else:
            score += 0.5  # Missing clear action verb
        
        # 3. Explains the "Why" (0-2.5 points)
        # Check for context, purpose, and reasoning
        why_indicators = [
            "because", "in order to", "so that", "to help", "to ensure",
            "purpose:", "goal:", "why:", "reason:", "intent:",
            "this will", "this helps", "need to", "required for",
            "aimed at", "designed to", "intended to", "meant to"
        ]
        
        context_keywords = [
            "context:", "background:", "scenario:", "situation:",
            "use case:", "for use in", "will be used"
        ]
        
        why_count = sum(1 for indicator in why_indicators if indicator in prompt_lower)
        context_count = sum(1 for keyword in context_keywords if keyword in prompt_lower)
        
        total_why = why_count + context_count
        
        if total_why >= 3:
            score += 2.5  # Strong explanation of why
        elif total_why >= 2:
            score += 2.0
        elif total_why >= 1:
            score += 1.5
        else:
            score += 0.5
        
        # 4. Uses Frameworks (0-2 points)
        # Check for structured framework elements
        framework_indicators = {
            # RGIO (Role-Goal-Input-Output)
            'rgio': ['role:', 'goal:', 'input:', 'output:'],
            # CARE (Context-Ask-Rules-Examples)
            'care': ['context:', 'ask:', 'rules:', 'examples:'],
            # PAST (Purpose-Audience-Style-Task)
            'past': ['purpose:', 'audience:', 'style:', 'task:'],
            # Common structural elements
            'general': [
                'objective:', 'requirements:', 'constraints:', 'format:',
                'steps:', 'process:', 'deliverable:', 'success criteria:'
            ]
        }
        
        framework_score = 0
        framework_matches = 0
        
        # Check each framework
        for framework_name, indicators in framework_indicators.items():
            matches = sum(1 for indicator in indicators if indicator in prompt_lower)
            framework_matches += matches
            
            # Bonus for complete framework usage
            if framework_name in ['rgio', 'care', 'past']:
                if matches >= 3:  # Most of the framework present
                    framework_score += 2.0
                    break  # Don't double count
        
        # If no complete framework, give partial credit for structured elements
        if framework_score == 0:
            if framework_matches >= 4:
                framework_score = 2.0
            elif framework_matches >= 3:
                framework_score = 1.5
            elif framework_matches >= 2:
                framework_score = 1.0
            else:
                framework_score = 0.5
        
        score += framework_score
        
        # Final capping and rounding
        return max(1.0, min(10.0, round(score, 1)))
    
    @staticmethod
    def _score_specificity(prompt: str) -> float:
        """
        Score specificity: 0-10
        Does it ask for specific formats, examples, metrics?
        """
        specificity_keywords = ["specific", "format", "example", "detail", "metric", "number", "exact", "type"]
        count = sum(prompt.lower().count(kw) for kw in specificity_keywords)
        
        # Check for vague terms
        vague_terms = ["something", "anything", "stuff", "thing", "etc."]
        vague_count = sum(prompt.lower().count(vg) for vg in vague_terms)
        
        score = 5.0 + (count * 1.5) - (vague_count * 2.0)
        return max(1.0, min(10.0, score))
    
    @staticmethod
    def _score_structure(prompt: str) -> float:
        """
        Score structure: 0-10
        Is it organized logically (intro, main content, conclusion)?
        """
        lines = [l.strip() for l in prompt.split('\n') if l.strip()]
        
        if len(lines) < 3:
            return 4.0
        
        score = 6.0
        
        # Bonus for bullet points or numbered lists
        if any(line.startswith(('-', '*', '•')) or re.match(r'^\d+\.', line) for line in lines):
            score += 2.0
        
        # Check for logical flow markers
        flow_markers = ["first", "second", "then", "finally", "therefore", "as a result"]
        if any(marker in prompt.lower() for marker in flow_markers):
            score += 1.5
        
        return min(10.0, score)
    
    @staticmethod
    def _score_context(prompt: str) -> float:
        """
        Score context: 0-10
        Evaluates constraint quality: failure modes, explicit language, structure, 
        specificity, and balance of positive/negative constraints.
        """
        prompt_lower = prompt.lower()
        score = 0.0
        
        # 1. FAILURE MODE PREVENTION (0-2.5 points)
        # Check for explicit "what to avoid" statements
        failure_mode_indicators = [
            "don't", "do not", "never", "avoid", "exclude", 
            "must not", "shouldn't", "without", "refrain from"
        ]
        failure_mode_count = sum(1 for indicator in failure_mode_indicators 
                                  if indicator in prompt_lower)
        
        if failure_mode_count >= 4:
            score += 2.5  # Strong failure mode prevention
        elif failure_mode_count >= 2:
            score += 2.0
        elif failure_mode_count >= 1:
            score += 1.0
        else:
            score += 0.0  # No failure mode prevention
        
        # 2. EXPLICIT STRICT LANGUAGE (0-2.5 points)
        # Check for strong constraint language
        strict_language = [
            "must", "exactly", "precisely", "required", "mandatory",
            "always", "never", "only", "strictly"
        ]
        strict_count = sum(1 for term in strict_language 
                           if term in prompt_lower)
        
        if strict_count >= 4:
            score += 2.5  # Very strict and clear
        elif strict_count >= 3:
            score += 2.0
        elif strict_count >= 2:
            score += 1.5
        elif strict_count >= 1:
            score += 1.0
        else:
            score += 0.0
        
        # 3. ORGANIZED STRUCTURE (0-2.0 points)
        # Check for bulleted/numbered constraint lists
        lines = prompt.split('\n')
        bullet_lines = sum(1 for line in lines 
                           if re.match(r'^\s*[-*•]\s', line) or 
                              re.match(r'^\s*\d+\.', line))
        
        if bullet_lines >= 5:
            score += 2.0  # Well-structured with multiple bullets
        elif bullet_lines >= 3:
            score += 1.5
        elif bullet_lines >= 1:
            score += 1.0
        else:
            score += 0.0
        
        # 4. CONSTRAINT QUANTITY (0-1.5 points)
        # Check if constraint count is optimal (3-7 constraints)
        # Count distinct constraint statements
        constraint_markers = [
            "must", "don't", "never", "avoid", "should", 
            "required", "limit", "maximum", "minimum"
        ]
        constraint_count = sum(1 for marker in constraint_markers 
                               if marker in prompt_lower)
        
        if 3 <= constraint_count <= 7:
            score += 1.5  # Optimal constraint quantity
        elif 2 <= constraint_count <= 10:
            score += 1.0  # Acceptable range
        elif constraint_count > 10:
            score += 0.5  # Too many constraints (overwhelming)
        else:
            score += 0.0  # Too few constraints
        
        # 5. SPECIFIC & CONCRETE (0-1.5 points)
        # Check for concrete constraints with numbers/formats
        concrete_patterns = [
            r'\d+\s*words?',
            r'\d+\s*(?:characters?|lines?|pages?|items?)',
            r'(?:maximum|minimum|exactly|at least)\s+\d+',
            r'between\s+\d+\s*(?:and|to)\s*\d+',
            r'format:',
            r'style:',
            r'tone:'
        ]
        
        concrete_count = sum(1 for pattern in concrete_patterns 
                             if re.search(pattern, prompt_lower))
        
        if concrete_count >= 3:
            score += 1.5  # Highly specific
        elif concrete_count >= 2:
            score += 1.0
        elif concrete_count >= 1:
            score += 0.5
        else:
            score += 0.0
        
        # Penalty for vague language
        vague_terms = ["concise", "good", "nice", "appropriate", "suitable"]
        vague_count = sum(1 for term in vague_terms if term in prompt_lower)
        score -= (vague_count * 0.3)
        
        return max(1.0, min(10.0, round(score, 1)))
    
    @staticmethod
    def _score_constraints(prompt: str) -> float:
        """
        Score constraints: 0-10
        Are limitations, rules, or constraints defined?
        """
        constraint_keywords = ["don't", "must", "cannot", "avoid", "limit", "constraint", "requirement", "not more than", "no more than"]
        count = sum(prompt.lower().count(kw) for kw in constraint_keywords)
        
        if count == 0:
            return 3.0
        elif count >= 3:
            return 9.0
        else:
            return 6.0
    
    @staticmethod
    def _score_task_breakdown(prompt: str) -> float:
        """
        Score task breakdown: 0-10
        Evaluates whether the task is appropriately broken down,
        regardless of total step count. Rewards consistency between
        stated intent and actual structure.
        """
        prompt_lower = prompt.lower()
        
        # Step 1: Check if user explicitly states number of steps
        stated_patterns = [
            r'(\d+)\s+steps?',           # "3 steps", "5 step"
            r'there\s+(?:are|is)\s+(\d+)', # "there are 3", "there is 1"
            r'(\d+)\s+(?:parts?|phases?|stages?)', # "2 parts", "4 phases"
            r'(two|three|four|five|six|seven|eight|nine|ten)\s+(?:steps?|parts?|phases?)', # "three steps"
        ]
        
        # Word to number mapping
        word_to_num = {
            'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
            'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
            'multiple': -1, 'several': -1, 'many': -1  # Special: unspecified count
        }
        
        stated_count = None
        for pattern in stated_patterns:
            match = re.search(pattern, prompt_lower)
            if match:
                count_str = match.group(1)
                if count_str.isdigit():
                    stated_count = int(count_str)
                elif count_str in word_to_num:
                    stated_count = word_to_num[count_str]
                break
        
        # Step 2: Count actual structural elements
        breakdown_patterns = {
            'numbered': r'^\d+\.',           # 1. 2. 3.
            'step_format': r'\bstep\s+\d+',  # Step 1, Step 2
            'bullets': r'^[-*•]\s',          # - * •
            'letters': r'^[a-z]\)',          # a) b) c)
        }
        
        structure_found = False
        actual_count = 0
        
        for pattern_name, pattern in breakdown_patterns.items():
            matches = re.findall(pattern, prompt, re.MULTILINE | re.IGNORECASE)
            if matches:
                structure_found = True
                actual_count = max(actual_count, len(matches))
        
        # Step 3: Check for sequential words (softer structure)
        sequential_words = ['first', 'second', 'then', 'next', 'after that', 'finally', 'lastly']
        sequential_count = sum(1 for word in sequential_words if word in prompt_lower)
        
        # Step 4: Calculate score based on consistency and clarity
        
        # Perfect case: States count AND provides matching structure
        if stated_count and structure_found and stated_count > 0:
            if actual_count == stated_count:
                return 10.0  # Perfect match: "3 steps" + exactly 3 items
            elif abs(actual_count - stated_count) == 1:
                return 9.0   # Close match: off by 1
            elif actual_count > stated_count:
                return 8.5   # Provided more than promised (good)
            else:
                return 7.0   # Provided fewer than promised (inconsistent)
        
        # Good case: States "multiple/several" and provides structure
        if stated_count == -1 and structure_found:
            if actual_count >= 3:
                return 9.5   # Multiple steps, well-structured
            else:
                return 8.0   # Said "multiple" but only 2 items
        
        # Good case: Has clear structure (no explicit count stated)
        if structure_found:
            if actual_count >= 5:
                return 9.0   # Many steps, well-organized
            elif actual_count >= 3:
                return 8.5   # Several steps, clear
            elif actual_count >= 2:
                return 8.0   # Few steps but structured
            else:
                return 7.0   # Minimal structure
        
        # Moderate case: Uses sequential words but no formal structure
        if sequential_count >= 4:
            return 7.0   # Clear flow with many markers
        elif sequential_count >= 2:
            return 6.0   # Some flow indicators
        elif sequential_count >= 1:
            return 5.0   # Minimal flow
        
        # Poor case: No breakdown at all
        return 3.0
    
    @staticmethod
    def _score_completeness(prompt: str) -> float:
        """
        Score completeness: 0-10
        Does it cover all necessary aspects?
        """
        required_elements = ["input", "output", "process", "goal", "format"]
        coverage = sum(1 for elem in required_elements if elem in prompt.lower())
        
        score = 2.0 + (coverage / len(required_elements) * 8.0)
        return min(10.0, score)
    
    @staticmethod
    def _generate_suggestions(scores: Dict[str, float], prompt: str) -> List[str]:
        """
        Generate 3 concrete improvement suggestions based on lowest scores.
        """
        sorted_scores = sorted(scores.items(), key=lambda x: x[1])
        suggestions = []
        
        # Map criterion to suggestion
        suggestion_map = {
            "clarity": "Break long sentences into shorter ones. Use active voice. Remove jargon or define technical terms.",
            "objective": "Start with an action verb (e.g., 'Generate 5 headline variations'). Be explicit and measurable with specific numbers. Explain the 'why' behind your goal (e.g., 'to increase CTR by 15%'). Use frameworks like RGIO (Role-Goal-Input-Output) to structure your objective.",
            "specificity": "Ask for specific formats or examples. Include numeric targets or exact requirements.",
            "structure": "Organize your prompt with bullet points or numbered steps for better readability.",
            "context": "Add explicit constraints using 'must', 'never', or 'exactly'. Specify failure modes with 'don't' or 'avoid' (e.g., 'Don't fabricate data'). Organize constraints as bulleted lists. Keep 3-7 essential constraints with concrete, measurable limits.",
            "constraints": "Define clear limitations (e.g., 'in 200 words', 'avoid profanity', 'exclude X').",
            "task_breakdown": "Break complex tasks into sequential steps. Use 'first', 'then', 'finally' to show order.",
            "completeness": "Specify the input format, desired output format, and any edge cases to handle.",
        }
        
        # Get top 3 lowest scoring criteria
        for criterion, score in sorted_scores[:3]:
            if criterion in suggestion_map:
                suggestions.append(suggestion_map[criterion])
        
        return suggestions[:3]






