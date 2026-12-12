"""Strict Hypothesis-Driven Development contract for the Atlas register."""
import math
import re

VERSION='hdd/v1'
ASSUMPTION_STATES={'unvalidated','supported','contradicted','retired'}
HYPOTHESIS_STATES={'draft','approved-for-isolated-test','tested'}
OPERATORS={'<','<=','>','>=','='}
TEXT_FIELDS=('capability','outcome','baseline','guardrail','disconfirm')
WORDS=re.compile(r'\b[\w-]+\b')

def require(condition,message):
    if not condition:
        raise ValueError(message)

def meaningful(s,minimum=3):
    return isinstance(s,str) and len(WORDS.findall(s))>=minimum and not re.search(
        r'\b(?:TBD|TODO|placeholder)\b|<[^<>]+>',s,re.I)

def validate_assumption(record,known_entries,known_claims):
    ident=record['id']
    require(record['entry'] in known_entries,f"{ident}: assumption needs a valid technology")
    require(meaningful(record['statement'],5),f"{ident}: write a specific assumption")
    require(meaningful(record['disconfirm'],5),f"{ident}: write what would disconfirm the assumption")
    require(record['status'] in ASSUMPTION_STATES,f"{ident}: invalid assumption status")
    basis=record['basis']
    require(isinstance(basis,list) and len(basis)==len(set(basis)),f"{ident}: assumption basis must be a list without duplicates")
    require(all(b in known_claims and known_claims[b]['entry']==record['entry'] for b in basis),
            f"{ident}: assumption basis must reference known claims about the same technology")
    require(record['status'] not in {'supported','contradicted'} or bool(basis),
            f"{ident}: supported or contradicted assumptions need linked evidence")

def validate_hypothesis(record,assumptions):
    ident=record['id']
    require(record['status'] in HYPOTHESIS_STATES,f"{ident}: invalid hypothesis status")
    for key in ('gap','plan'):
        require(meaningful(record[key],5),f"{ident}: write a specific {key}")
    ids=record['assumptions']
    require(isinstance(ids,list) and bool(ids) and len(ids)==len(set(ids)),
            f"{ident}: requires one or more unique assumption links")
    for aid in ids:
        require(aid in assumptions and assumptions[aid]['entry']==record['entry'],
                f"{ident}: unknown or unrelated assumption {aid}")
        require(record['status']!='approved-for-isolated-test' or assumptions[aid]['status'] not in {'retired','contradicted'},
                f"{ident}: cannot approve an experiment based on a retired or contradicted assumption")
    h=record['hdd']
    require(isinstance(h,dict) and h.get('version')==VERSION,f"{ident}: strict {VERSION} is required")
    for key in TEXT_FIELDS:
        require(meaningful(h.get(key),5),f"{ident}: HDD requires specific {key}")
    sig=h.get('signal')
    require(isinstance(sig,dict),f"{ident}: HDD requires structured measurable signal")
    for key in ('metric','unit','sample','window'):
        require(meaningful(sig.get(key),1 if key=='unit' else 2),f"{ident}: missing measurable signal {key}")
    require(sig.get('operator') in OPERATORS,f"{ident}: invalid signal comparison")
    number=sig.get('threshold')
    require(type(number) in (int,float) and math.isfinite(number),f"{ident}: signal threshold must be numeric")
