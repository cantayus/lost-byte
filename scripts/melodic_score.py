"""Lead sheets and offline stereo renderer for Lost Byte.

Each bar begins with a diatonic chord degree, followed by melody degrees.
A slash gives the duration in eighth notes. Zero is a rest. Unwritten time
at the end of a bar is silent. A and B each have eight bars, followed by a
short return to the opening and a closing phrase. Rendered tails wrap.
"""
from dataclasses import dataclass
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import argparse
import hashlib
import json
import math
import subprocess
import tempfile
import numpy as np
from scipy.io.wavfile import write

SR = 44100
MAJOR = (0, 2, 4, 5, 7, 9, 11)
DORIAN = (0, 2, 3, 5, 7, 9, 10)
MINOR = (0, 2, 3, 5, 7, 8, 10)
MIX = (0, 2, 4, 5, 7, 9, 10)
ROUTES = ('train', 'ship', 'packet', 'signal', 'induction', 'reflection')


@dataclass(frozen=True)
class Tune:
    title: str
    key: int
    mode: tuple
    bpm: int
    beats: int
    lead: str
    partner: str
    feel: str
    phrases: str


TUNES = {
'campus': Tune('Pocket Full of Sky', 65, MAJOR, 76, 4, 'keys', 'bell', 'sway', """
1 3/2 5 6 5/3 | 4 3 2 1/3 0 3 4 | 6 5/2 3 1 2/2 3 | 5 2/4 0/2 2 4
1 3/2 5 6 8/3 | 4 6/2 5 3 4/2 6 | 5 5/2 2/2 7/2 2 | 1 1/5
6 8/3 7 6/2 5 3 | 3 5/3 3 2/2 | 4 4/2 6/2 8 7 6 | 1 5/4 0 3 4 5
2 6/2 4 2 4/2 | 4 8/3 6 5/2 4 | 5 2/2 4 5 7/2 2 | 1 3/2 2 1/4
"""),
'harbor': Tune('A Letter on the Tide', 62, MAJOR, 84, 3, 'keys','flute','lilt', """
1 0 3 5/2 6 5 | 4 4/2 3 2 1/2 | 1 0 3 5/2 8 7 | 5 5/3 2/2
6 3 5 6/2 8 6 | 4 4/3 3 2 | 5 2 4 5 7 5 2 | 1 1/4
4 6/2 8 9 8/2 | 1 5/2 3 5/3 | 2 4/2 6 4 2 | 5 5/3 0 4 5
6 8/2 7 6 5/2 | 4 6/2 4 3 2 | 5 2/2 5 7 2/2 | 1 1/4 0 2
"""),
'memory': Tune('Paper Boats on Glass', 67, MAJOR, 70, 4,'glass','keys','tide', """
1 5/3 3 2/2 3 | 6 1/4 0 3 5 | 4 6/3 5 3/2 1 | 5 2/4 0/3
1 5/3 8 7/2 5 | 6 6/4 0 5 3 | 4 4/2 6 5 3/2 2 | 1 1/6
3 7/2 5 3 5/3 | 6 8/3 7 6/3 | 2 4/2 6 8 9/3 | 5 7/4 5/2
4 6/2 8 6 4/3 | 1 5/3 3 1/2 | 5 2/2 5 4 2/2 7 | 1 8/5
"""),
'tensor': Tune('Thread by Thread', 60, DORIAN, 94, 4,'mallet','keys','weave', """
1 1 3 5/2 0 4 3/2 | 4 2 4 6/2 4/2 | 1 1 3 5/2 0 6 8/2 | 7 7/3 4 2/2
4 4 6 8/2 6 5 4 | 1 3/2 1 3 5/3 | 7 4 2 4/2 2/2 7 | 1 1/5
6 6/2 8 9 8/2 6 | 4 4/2 2 4 6/3 | 1 5 8 10/2 8/2 5 | 7 7/4 4 2
4 6/2 8 6 4 2 4 | 1 5/2 3 1 3/2 | 7 4 2 7/2 2 4 2 | 1 1/5
"""),
'orchard': Tune('Pip and the Pocket Watch', 65, MAJOR, 99, 3,'pluck','mallet','tiptoe', """
1 3 5 3/2 0 2 | 4 1 4 6/2 4/2 | 1 3 5 3/2 0 6 | 5 5/3 2/2
6 3 5 6 8 6/2 | 4 4 6 4/2 3 | 5 2 4 5 2 7 | 1 8/4
4 6 8 6/2 4 | 3 5 7 5/2 3 | 2 4 6 4/2 2 | 5 5/3 0 2 5
1 8/2 5 3 1 | 4 6/2 4 3 2 | 5 2 5 7 5 2 | 1 1/4
"""),
'board': Tune('Copper Café', 60, MAJOR, 82, 4,'rhodes','pluck','sway', """
1 0 3 5/3 3 2 | 2 4/2 2 4 6/3 | 5 0 2 5/3 7 5 | 1 3/4 0 2 3
6 6/2 5 3 1/3 | 2 4/2 6 4 2/2 | 5 5/3 4 2 7 | 1 1/5
4 8/2 6 4 6/3 | 3 7/3 5 3/2 | 2 6/2 4 2 4/3 | 5 2/4 0 4 5
6 8/2 10 8 6/3 | 4 6/3 4 3 2 | 5 2/2 5 7 5/2 2 | 1 3/2 1/4
"""),
'storage': Tune('Postcards in a Drawer', 62, MINOR, 77, 3,'pluck','flute','tide', """
1 5/2 3 2 1/2 | 6 3/3 1 3 4 | 3 5/2 7 5 3/2 | 7 2/4
4 4/2 6 5 4/2 | 6 3/2 1 3 6/2 | 7 4/2 2 7 2 | 1 1/4
3 7/2 8 10 8/2 | 7 9/2 7 4 2/2 | 6 6/2 8 6 3/2 | 1 5/4
4 6 8 11/2 8 6 | 6 8/3 6 5 | 7 4/2 2 4 2 | 1 1/4
"""),
'power': Tune('One More Little Light', 60, MAJOR, 78, 4,'flute','rhodes','sway', """
1 1/2 3 4 5/3 | 6 6/2 5 3 1/2 | 4 1/2 4 5 6/3 | 5 5/4 2/2
6 3/2 5 6 8/3 | 4 6/3 4 3/2 | 5 2 4 5/2 7/2 5 | 1 3/2 1/4
4 4/2 6 8 9/3 | 1 8/4 5/2 | 2 6/2 4 2 4/3 | 5 7/3 5 2/2
6 8/2 7 6 5/3 | 4 4/2 6 4 3/2 | 5 2/2 5 4 2/2 7 | 1 1/5
"""),
'thermal': Tune('Leaves on the Updraft', 67, MAJOR, 72, 3,'flute','harp','tide', """
1 0 5 8/3 7 | 4 6/2 4 3 1/2 | 2 0 4 6/3 8 | 5 7/4
6 8/2 6 5 3/2 | 4 4/3 6 4 | 5 2/2 4 7 5 | 1 3/2 1/3
4 6/3 8 9 | 1 8/2 5 3 5/2 | 2 6/3 9 8 | 5 7/4
6 8/2 10 8 6 | 4 6/3 4 3 | 5 2/2 5 7 2 | 1 1/4
"""),
'network': Tune('Hello, Are You There?', 62, MIX, 95, 4,'keys','mallet','weave', """
1 5 5 0 3 5/2 6 | 4 6/2 4 0 1/2 | 1 5 5 0 3 8/2 6 | 7 7/3 4 2/2
4 4 6 0 8 6/2 4 | 1 3/2 5/2 1/2 | 7 2 4 0 7 4/2 2 | 1 1/5
6 6 8 0 10 8/2 6 | 4 8/3 6 4/2 | 1 5 8 0 10 8/2 5 | 7 7/3 4 2/2
4 6/2 4 1 4/3 | 1 5/2 3 1 3/2 | 7 4 2 0 7 2/2 | 1 1/5
"""),
'prism': Tune('When the Lights Come Up', 65, MAJOR, 80, 4,'glass','rhodes','lilt', """
1 3/2 5 8 9/2 8 | 4 6/3 4 1/2 | 1 3/2 5 8 10/2 8 | 5 7/4 5/2
6 8/2 6 5 3/3 | 4 4/2 6 8 6/2 | 5 5 7 9/2 7 5 2 | 1 1/5
4 6/2 8 9 11/3 | 1 10/3 8 5/2 | 2 9/2 6 4 2/3 | 5 7/4 5/2
6 8/2 10 8 6/3 | 4 6/3 4 3/2 | 5 2 4 7/2 9 7 5 | 1 8/6
"""),
'train': Tune('Window Seat', 67, MAJOR, 100, 4,'mallet','pluck','weave', """
1 3 0 3 5 6/2 5 | 4 4 0 4 6 8/2 6 | 1 3 0 3 5 8/2 9 | 5 7/3 5 2/2
6 3 5 6/2 8/2 6 | 4 6 4 1/2 4/2 | 5 2 4 5/2 7 5 2 | 1 1/5
4 8 0 6 8 9/2 8 | 3 7 0 5 7 5/2 | 2 6 0 4 6 9/2 6 | 5 7/4 2/2
1 8/3 5 3 2 | 4 4 6 8/2 6 4 | 5 5/2 2 5 7/2 2 | 1 1/5
"""),
'ship': Tune('A Sail for Two', 65, MAJOR, 75, 3,'flute','harp','lilt', """
1 1/3 3 5 | 4 6/3 5 4 | 1 3/2 5 6 8/2 | 5 7/4
6 6/2 5 3 1/2 | 4 4/3 1 4 | 5 2 5 7/2 5 2 | 1 1/4
4 4/3 6 8 | 1 8/3 5 3 | 2 4/2 6 8 9/2 | 5 7/4
6 8/2 6 5 3 | 4 6/3 4 1 | 5 2/2 4 7 5 | 1 3 2 1/3
"""),
'packet': Tune('Postage Stamp Parade', 62, MAJOR, 97, 3,'pluck','keys','tiptoe', """
1 5 3 1/2 0 3 | 4 4 6 4/2 0 1 | 1 5 3 1/2 5 8 | 5 7/3 5
6 6 5 3/2 1 3 | 4 4/2 6 4 1 | 5 2 4 7/2 5 2 | 1 1/4
4 8 6 4/2 6 8 | 1 5 3 1/2 3 5 | 2 6 4 2/2 4 6 | 5 7/4
6 8 6 3/2 5 6 | 4 6 4 1/2 3 4 | 5 5 2 7 5 2 | 1 1/4
"""),
'signal': Tune('Two Tin Telephones', 64, MAJOR, 85, 4,'rhodes','bell','sway', """
1 3/2 0 5 3/2 1 | 2 2/2 0 4 6/2 4 | 5 2/2 0 5 7/2 5 | 1 3/4
6 6/2 0 8 6 5 3 | 4 4/2 0 6 4/2 1 | 5 2/2 4 7 5/2 2 | 1 1/5
4 6/2 0 8 9/2 8 | 3 7/2 0 5 3/2 | 2 4/2 0 6 8/2 6 | 5 7/4
6 8/3 6 5 3 | 4 6/3 4 3 2 | 5 2 4 5/2 7/2 2 | 1 1/5
"""),
'induction': Tune('Little Copper Coil', 60, DORIAN, 89, 3,'mallet','flute','lilt', """
1 1 3 4 5/2 | 4 6/2 4 2 4 | 1 1 3 5 8/2 | 7 7/3 4 2
4 4 6 8 6/2 | 1 5/2 3 1 3 | 7 4 2 7 4 2 | 1 1/4
6 6 8 9 10/2 | 4 8/2 6 4 2 | 1 5 8 9 10/2 | 7 7/3 4 2
4 6/2 4 6 8 | 1 5/2 3 1 | 7 2/2 4 7 2 | 1 1/4
"""),
'reflection': Tune('The Other Window', 69, MINOR, 68, 4,'harp','glass','tide', """
1 3/3 2 1/3 | 6 1/2 3 6 5/2 3 | 3 5/3 7 8/2 7 | 7 4/3 2 7/2
4 4/3 6 8/2 6 | 6 3/3 1 3/2 | 7 2/2 4 7 4/2 2 | 1 1/6
3 5/2 7 8 10/3 | 7 9/3 7 4/2 | 6 8/2 6 5 3/3 | 1 5/4
4 6/2 8 6 4/3 | 6 3/2 1 3 6/2 | 7 4/2 7 4 2/3 | 1 1/5
"""),
}

def bars(tune):
    written = []
    for row in tune.phrases.strip().splitlines():
        for measure in row.split('|'):
            root, *tokens = measure.split()
            events, position = [], 0
            for token in tokens:
                degree, _, length = token.partition('/')
                length = int(length or 1)
                if int(degree):
                    events.append((position, int(degree), length))
                position += length
            assert position <= 2*tune.beats, (tune.title, measure)
            written.append((int(root), events))
    assert len(written) == 16
    return written + written[:4] + written[4:8]


def filename(key):
    return 'campus-theme' if key == 'campus' else 'score-' + key


def pitch(tune, degree):
    octave, step = divmod(degree-1, 7)
    return tune.key + 12*octave + tune.mode[step]


def sound(voice, midi, gate):
    f = 440*2**((midi-69)/12)
    release = {'pad':.69,'bass':.19,'flute':.26,'glass':.70,'bell':.72,
               'mallet':.33,'pluck':.34,'keys':.50,'rhodes':.52,'harp':.56}[voice]
    t = np.arange(math.ceil((gate+release)*SR))/SR
    phase = 2*np.pi*f*t
    if voice == 'pad':
        y = .46*np.sin(phase*.9985) + .46*np.sin(phase*1.0016) + .075*np.sin(phase*2)
        attack, lifetime = .17, 7
    elif voice == 'flute':
        breath = .0015*(1-np.exp(-t/.28))*np.sin(2*np.pi*4.7*t)
        p = 2*np.pi*f*np.cumsum(1+breath)/SR
        y = .92*np.sin(p)+.13*np.sin(2*p)+.045*np.sin(3*p)
        attack, lifetime = .045, 4
    elif voice == 'bass':
        y = np.sin(phase)+.21*np.sin(2*phase)*np.exp(-t/.40)
        attack, lifetime = .025, 1.3
    else:
        # The small upper transient gives the ear a note onset without a drum.
        # Each keyboard has a different spectrum and release under the fingers.
        spectrum = {
            'keys':((2,.31,.26),(3,.12,.46),(5,.055,.12)),
            'rhodes':((2,.17,.60),(3,.23,.24),(4,.09,.13)),
            'glass':((2,.22,.68),(3.01,.14,.35),(4.02,.10,.17)),
            'bell':((2.005,.28,.48),(3.01,.18,.27),(4.16,.11,.12)),
            'mallet':((2,.13,.15),(4,.36,.13),(6,.11,.07)),
            'pluck':((2,.46,.30),(3,.21,.17),(4,.12,.09)),
            'harp':((2,.38,.43),(3,.22,.24),(4,.12,.17)),
        }[voice]
        y = np.sin(phase)
        for ratio, strength, decay in spectrum:
            y += strength*np.sin(phase*ratio)*np.exp(-t/decay)
        attack = .007 if voice in ('mallet','pluck') else .012
        lifetime = {'keys':1.08,'rhodes':1.48,'glass':1.23,'bell':.94,
                    'mallet':.40,'pluck':.52,'harp':.90}[voice]
    y *= (1-np.exp(-t/attack))*np.exp(-t/lifetime)*np.exp(-5*np.maximum(t-gate,0)/release)
    y[-150:] *= np.linspace(1,0,150)
    return y


def compose(key):
    tune = TUNES[key]
    measures = bars(tune)
    beat = 60/tune.bpm
    bar = beat*tune.beats
    frames = round(SR*bar*len(measures))
    mix = np.zeros((frames,2))
    rng = np.random.default_rng(int(hashlib.sha256(key.encode()).hexdigest()[:12],16))

    def play(when, voice, midi, seconds, gain, pan):
        wave = sound(voice, midi, seconds)
        at = round(when*SR) % frames
        angle = (pan+1)*np.pi/4
        samples = wave[:,None]*np.array([np.cos(angle),np.sin(angle)])*gain
        n = min(len(wave),frames-at)
        mix[at:at+n] += samples[:n]
        if n < len(wave):
            mix[:len(wave)-n] += samples[n:]

    for i,(root,melody) in enumerate(measures):
        start = i*bar
        middle = 8 <= i < 16
        last = i == len(measures)-1
        # Keep the upper chord voices in a close register behind the tune.
        chord = [pitch(tune, root+j)-12 for j in (0,2,4)]
        chord = sorted(n+12 if n<52 else n-12 if n>65 else n for n in chord)
        color = pitch(tune,root+(5 if root==1 else 6))-12
        while color<54: color+=12
        while color>68: color-=12
        for j,note in enumerate(chord+[color]):
            play(start+j*.015,'pad',note,bar*.81,.077 if j!=3 else .043,(-.48,-.2,.27,.51)[j])
        bass = pitch(tune,root)-24
        if bass<38: bass+=12
        play(start,'bass',bass,beat*1.27,.32,-.04)
        if i%2==0 and tune.feel!='tide' and not last:
            play(start+beat*(tune.beats-.85),'bass',bass+7,beat*.42,.13,-.06)

        # The course's motion is carried by a picked accompaniment. At a
        # cadence the picking hand lifts to leave room for the lead to land.
        patterns = {
            'sway': [(0.5,0),(1.5,2),(2.75,1),(3.5,2)],
            'lilt': [(0.55,0),(1.0,1),(2.0,2),(2.55,1)],
            'weave': [(0.5,0),(1.25,1),(1.75,2),(2.5,1),(3.5,2)],
            'tiptoe': [(0.55,0),(1.1,2),(2.05,1)],
            'tide': [(0.1,0),(0.96,1),(1.87,2),(2.80,1)],
        }
        for j,(off,idx) in enumerate(patterns[tune.feel]):
            if off>=tune.beats or (last and off>1): continue
            play(start+beat*off+rng.uniform(0,.011),'harp' if tune.lead!='harp' else 'keys',
                 chord[idx],beat*.60,.145 if j==0 else .106,.30)
        for j,(slot,degree,span) in enumerate(melody):
            when = start+slot*beat/2
            gate = span*beat/2*(.92 if tune.lead=='flute' else .84)
            # Let the ends of sung phrases soften. In the middle eight the
            # second player takes two phrases and answers the remaining two.
            voice = tune.partner if middle and i%4 in (2,3) else tune.lead
            play(when+rng.uniform(0,.008),voice,pitch(tune,degree),gate,
                 (.61 if j==0 else .54)*(1.06 if middle else 1)*rng.uniform(.97,1.03),-.085)
        used = max((s+d for s,_,d in melody),default=0)
        if i%4 in (1,3) and used <= tune.beats*2-1 and not last:
            # A brief answer in the rest, in the upper voice of the current chord.
            play(start+(tune.beats-.45)*beat,tune.partner,chord[-1]+12,beat*.40,.135,.37)

    dry = mix.copy()
    for delay,level in ((.051,.085),(.108,.06),(.228,.085),(.371,.067),(.53,.038),(.73,.020)):
        mix += np.roll(dry[:,::-1],round(delay*SR),axis=0)*level
    return mix


def render(job):
    key, outdir, keep = job
    tune = TUNES[key]
    wave = compose(key)
    with tempfile.TemporaryDirectory() as tmp:
        raw = Path(tmp)/'raw.wav'
        write(raw,SR,wave.astype(np.float32))
        meter = subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(raw),
              '-af','loudnorm=I=-20:TP=-3:LRA=10:print_format=json','-f','null','-'],
              capture_output=True,check=True)
        stats=json.loads('{'+meter.stderr.decode().rsplit('{',1)[1].split('}')[0]+'}')
        gain = min(-20-float(stats['input_i']),-3.2-float(stats['input_tp']))
        wave *= 10**(gain/20)
        write(raw,SR,wave.astype(np.float32))
        if keep: (outdir/(filename(key)+'.wav')).write_bytes(raw.read_bytes())
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(raw),
                  '-c:a','aac','-b:a','120k','-movie_timescale',str(SR),'-movflags','+faststart',
                  '-metadata','title='+tune.title,'-metadata','album=Lost Byte',
                  str(outdir/(filename(key)+'.m4a'))],check=True)
    print(f'{key:12} {tune.title}  {len(wave)/SR:.2f}s',flush=True)


def main(defaults):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path,nargs='?')
    parser.add_argument('pieces',nargs='*',choices=None)
    parser.add_argument('--cues',type=Path)
    parser.add_argument('--samples',type=Path,help='Accepted for compatibility with earlier render commands')
    parser.add_argument('--jobs',type=int,default=2)
    parser.add_argument('--keep-wave',action='store_true')
    args=parser.parse_args()
    keys=args.pieces or list(defaults)
    for key in keys:
        if key not in TUNES: parser.error('Unknown piece '+key)
    if args.cues:
        cues={}
        for key in keys:
            tune=TUNES[key]
            bar=tune.beats*60/tune.bpm
            length = len(bars(tune))
            rival_sample = round(8*bar*SR)
            loop_samples = round(length*bar*SR)
            mode = {MAJOR:'major', MINOR:'minor', MIX:'mixolydian', DORIAN:'dorian'}[tune.mode]
            cues[key] = dict(title=tune.title, key=tune.key, mode=mode, bpm=tune.bpm,
                             beatsPerBar=tune.beats, subdivisions=tune.beats*2, bars=length,
                             rivalBar=8, sampleRate=SR, rivalSample=rival_sample,
                             loopSamples=loop_samples, rivalSeconds=rival_sample/SR,
                             middle=rival_sample/SR, duration=loop_samples/SR)
        args.cues.write_text(json.dumps(cues,indent=2)+'\n')
    if args.directory:
        args.directory.mkdir(parents=True,exist_ok=True)
        with ProcessPoolExecutor(max_workers=args.jobs) as pool:
            list(pool.map(render,[(key,args.directory,args.keep_wave) for key in keys]))
    elif not args.cues:
        parser.error('Supply an output directory or --cues')


if __name__=='__main__':
    main(TUNES)
