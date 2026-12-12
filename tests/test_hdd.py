import copy
import unittest
import atlas
from build_candidates import build
from hdd import validate_hypothesis

class HDDTests(unittest.TestCase):
    def setUp(self):
        p=atlas.projection()
        self.assumptions={a['id']:a for a in p['assumptions']}
        self.h=copy.deepcopy(p['hypotheses'][0])

    def test_verified_projection_has_linked_assumptions(self):
        validate_hypothesis(self.h,self.assumptions)
        self.assertTrue(self.h['assumptions'])

    def test_no_assumption_no_admission(self):
        self.h['assumptions']=[]
        with self.assertRaisesRegex(ValueError,'requires one or more'):
            validate_hypothesis(self.h,self.assumptions)

    def test_unrelated_assumption_rejected(self):
        self.h['assumptions']=[next(a['id'] for a in self.assumptions.values() if a['entry']!=self.h['entry'])]
        with self.assertRaisesRegex(ValueError,'unrelated assumption'):
            validate_hypothesis(self.h,self.assumptions)

    def test_qualitative_threshold_rejected(self):
        self.h['hdd']['signal']['threshold']='improve sufficiently'
        with self.assertRaisesRegex(ValueError,'numeric'):
            validate_hypothesis(self.h,self.assumptions)

    def test_unversioned_template_rejected(self):
        del self.h['hdd']['version']
        with self.assertRaisesRegex(ValueError,'strict'):
            validate_hypothesis(self.h,self.assumptions)

    def test_pending_candidates_compile_without_entering_approved_feeds(self):
        build(check=True)
        p=atlas.projection()
        self.assertFalse(any('google.com' in f['origin'] for f in p['sourcePolicy']['approved_feeds']))
