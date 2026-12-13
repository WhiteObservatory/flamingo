from django.test import SimpleTestCase
from .math_steps import check


class MathTest(SimpleTestCase):
    def test_parser(self):
        for s in ["1/0=1", "x/x=1", "x**2=4", "x*x=4", "a=3", "x+()=1",
                  "__import__('os')=0", "x=","2//3=0","2=3=4","2^4=16"]:
            with self.subTest(s=s):
                self.assertEqual(check([s])["status"],"unknown")

    def test_sets(self):
        for lines in [["2(x+3)=14","2x+6=14","2x=8","x=4"],
                      ["2/4=1/2"],["х/3=1/9","x=1/3"],["x=x","2=2"],
                      ["x=x+1","2x=2x+2"],["3x=-1","x=-1/3"]]:
            self.assertEqual(check(lines)["status"],"ok")
        for lines in [["2(x+3)=14","2x+3=14"],["2/4=1/3"],
                      ["x=3","0=0"],["x=1","x=2"],["x=x","0=1"]]:
            self.assertEqual(check(lines)["status"],"error")

    def test_api(self):
        url="/api/hub/math/check"
        self.assertEqual(self.client.get(url).status_code,405)
        for data in [{},{"lines":[]},{"lines":["x=1"]*13}]:
            self.assertEqual(self.client.post(url,data,content_type="application/json").status_code,400)
        reply=self.client.post(url,{"lines":["2(x+3)=14","2x+3=14","x=4"]},content_type="application/json").json()
        self.assertEqual(reply["line"],2)
        self.assertNotIn("x=4",reply["hint"])

    def test_explanation(self):
        for lines, expected in [(["2(x+3)=14"], "x = 4"), (["3x=-1"], "x = -1/3"),
                                (["x=1", "x=2"], None), (["x=x"], None)]:
            data = self.client.post("/api/hub/math/check", {"lines": lines,"explain": True},
                                    content_type="application/json").json()
            self.assertEqual(data.get("solution",[None])[-1], expected)
