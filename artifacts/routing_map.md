# Universal Goal Routing Map

This map translates high-level user goals into a set of required capabilities and the corresponding tools (Skills & MCPs) needed to fulfill them.

**Usage**: Agents MUST consult this map during the [Asset Identification] phase of the Global SOP.

## 🗺️ Capability-Based Mapping

### 1. Domain: Software Engineering (Code)
| User Goal | Required Capabilities | Skills & Tools |
| :--- | :--- | :--- |
| **New Feature/Module Dev** | Spec Definition $\to$ Implementation $\to$ Quality Assurance | `spec-driven-development` $\to$ `incremental-implementation` $\to$ `test-driven-development` + `bash` (tests) |
| **Bug Fixing & Stability** | Root Cause Analysis $\to$ Patching $\to$ Regression Testing | `debugging-and-error-recovery` $\to$ `doubt-driven-development` $\to$ `code-review-and-quality` |
| **Performance Tuning** | Profiling $\to$ Optimization $\to$ Benchmarking | `performance-optimization` $\to$ `code-simplification` + `bash` (benchmark scripts) |
| **Codebase Migration** | Dependency Analysis $\to$ Refactoring $\to$ Validation | `deprecation-and-migration` $\to$ `source-driven-development` $\to$ `code-simplification` |
| **CI/CD Pipeline Setup** | Automation Workflow $\to$ Environment Config $\to$ Deploy | `ci-cd-and-automation` $\to$ `git-workflow-and-versioning` $\to$ `shipping-and-launch` |

### 2. Domain: Product Design & UX (Design)
| User Goal | Required Capabilities | Skills & Tools |
| :--- | :--- | :--- |
| **New UI/UX Interface** | UX Research $\to$ Visual Design $\to$ Prototyping | `design-brief` $\to$ `ui-ux-pro-max` $\to$ `figma-generate-design` $\to$ `frontend-design` |
| **Brand Identity Setup** | Visual Language $\to$ Asset Generation $\to$ Guidelines | `brand-guidelines` $\to$ `color-expert` $\to$ `imagegen` $\to$ `design-md` |
| **Marketing Creative** | Ad Psychology $\to$ Asset Production $\to$ Format Optimization | `marketing-psychology` $\to$ `ad-creative` $\to$ `fal-generate` $\to$ `screenshots-marketing` |
| **Data Visualization** | Insight Extraction $\to$ Visual Mapping $\to$ Implementation | `data-report` $\to$ `d3-visualization` $\to$ `canvas-design` $\to$ `frame-data-chart-nyt` |
| **Interactive Experience** | Motion Design $\to$ Interaction Logic $\to$ Fine-tuning | `gsap-core` $\to$ `threejs` $\to$ `flutter-animating-apps` $\to$ `shader-dev` |

### 3. Domain: Agent Orchestration (Agent)
| User Goal | Required Capabilities | Skills & Tools |
| :--- | :--- | :--- |
| **Complex Workflow Automation** | Task Decomposition $\to$ Tool Discovery $\to$ Execution Loop | `planning-and-task-breakdown` $\to$ `using-agent-skills` $\to$ `agent_global_sop.md` $\to$ `shipping-and-launch` |
| **Concept Refinement** | Requirements Gathering $\to$ Logical Structuring $\to$ Validation | `interview-me` $\to$ `idea-refine` $\to$ `doubt-driven-development` |
| **Knowledge Synthesis** | Context Extraction $\to$ Summary $\to$ Brain Integration | `context-engineering` $\to$ `documentation-and-adrs` $\to$ `MEMORY.md` / `USER.md` |

---

## 🔗 Logic Flow Example: "Payment Module Design & Dev"
**User Goal**: "Design and implement a secure Stripe payment module."

1. **Goal Decomposition**:
   - Requirement Gathering $\to$ UI Design $\to$ Backend Logic $\to$ Security Audit $\to$ Deployment.
2. **Routing Map Lookup**:
   - **UI Design**: `design-brief` $\to$ `ui-ux-pro-max` $\to$ `figma-generate-design`
   - **Backend Logic**: `spec-driven-development` $\to$ `incremental-implementation`
   - **Security Audit**: `security-and-hardening` $\to$ `doubt-driven-development`
   - **Deployment**: `ci-cd-and-automation` $\to$ `shipping-and-launch`
3. **Recursive discovery**:
   - `security-and-hardening` $\to$ suggests `code-review-and-quality`.
4. **Final Toolset**: [`design-brief`, `ui-ux-pro-max`, `figma-generate-design`, `spec-driven-development`, `incremental-implementation`, `security-and-hardening`, `doubt-driven-development`, `code-review-and-quality`, `ci-cd-and-automation`, `shipping-and-launch`]
