"""Run with python3 -m unittest discover -s tests."""
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1] / "dist"))
from video_formats import extract

BASE = "https://media.example.org/demo/main.mpd"
SAMPLE = """<MPD type="static" mediaPresentationDuration="PT4S"><Period>
<AdaptationSet mimeType="video/mp4">
 <SegmentTemplate duration="2" initialization="v$RepresentationID$.init" media="$RepresentationID$-$Number%03d$.m4s"/>
 <Representation id="a" height="144"/>
 <Representation id="b" height="720"/>
</AdaptationSet>
<AdaptationSet mimeType="audio/mp4"><Representation id="x">
 <SegmentTemplate initialization="audio.init" media="$Time$.m4s">
  <SegmentTimeline><S t="5" d="2" r="1"/></SegmentTimeline>
 </SegmentTemplate>
</Representation></AdaptationSet></Period></MPD>"""


class LocalVideo(unittest.TestCase):
    def parse(self, data, kind="dash"):
        return json.loads(extract(data,BASE,kind))

    def test_dash_tracks_and_selection(self):
        high, low = self.parse(SAMPLE)['formats']
        self.assertEqual((high['height'],low['height']),(720,144))
        self.assertEqual([s.split('/')[-1] for s in high['urls']],['vb.init','b-001.m4s','b-002.m4s'])
        self.assertEqual([s.split('/')[-1] for s in high['audio']],['audio.init','5.m4s','7.m4s'])

    def test_rejected_manifests(self):
        for data in [SAMPLE.replace('static','dynamic'),SAMPLE.replace('<Period>', '<Period><ContentProtection/>'),
                     SAMPLE.replace('r="1"', 'r="99999999"'),SAMPLE.replace('audio.init','//other.test/audio'),
                     SAMPLE.replace('audio.init','file:///private'), '<!DOCTYPE MPD>'+SAMPLE, '<MPD>']:
            self.assertEqual(self.parse(data),{})

    def test_public_files(self):
        data = {'name':'Video','privacy':{'id':1},'files':[
            {'resolution':{'id':480},'fileUrl':'/480.webm','size':123456},
            {'resolution':{'id':0},'fileUrl':'/audio.mp4'}]}
        item, = self.parse(json.dumps(data),'peer')['formats']
        self.assertEqual(item['urls'],['https://media.example.org/480.webm'])
        self.assertEqual(item['filesize'],123456)
        for opt in [{'downloadEnabled':False},{'privacy':{'id':3}},{'isLive':True},{'nsfw':True}]:
            self.assertEqual(self.parse(json.dumps({**data,**opt}),'peer'),{})
