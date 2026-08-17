grammar LoopOperationModeling

entry OperationDocument:
    'document' name=ID '{'
        ('import' imports+=QualifiedName)*
        elements+=OperationElement*
    '}';

OperationElement:
      Plan
    | Phase
    | WorkOrder
    | Policy
    | Profile
    | Candidate
    | Evidence
    | Review
    | Decision
    | TransitionRecord;

Plan:
    'plan' name=QualifiedName;

Phase:
    'phase' name=QualifiedName 'of' plan=[Plan:QualifiedName];

WorkOrder:
    'work-order' name=QualifiedName
    ('policy' policies+=[Policy:QualifiedName])*
    ('profile' profiles+=[Profile:QualifiedName])*
    ('candidate' candidates+=[Candidate:QualifiedName])*
    ('evidence' evidence+=[Evidence:QualifiedName])*
    ('review' reviews+=[Review:QualifiedName])*
    ('decision' decisions+=[Decision:QualifiedName])*;

Policy:
    'policy' name=QualifiedName
    ('requires-review' requiredReviews+=[Review:QualifiedName])*;

Profile:
    'profile' name=QualifiedName;

Candidate:
    'candidate' name=QualifiedName
    ('evidence' evidence+=[Evidence:QualifiedName])*;

Evidence:
    'evidence' name=QualifiedName;

Review:
    'review' name=QualifiedName
    ('candidate' candidate=[Candidate:QualifiedName])?;

Decision:
    'decision' name=QualifiedName
    ('for' workOrder=[WorkOrder:QualifiedName])?
    ('review' review=[Review:QualifiedName])?;

TransitionRecord:
    'transition-record' name=QualifiedName
    'from' from=[Phase:QualifiedName]
    'to' to=[Phase:QualifiedName]
    ('decision' decision=[Decision:QualifiedName])?;

QualifiedName returns string:
    ID ('.' ID)*;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_-]*/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
