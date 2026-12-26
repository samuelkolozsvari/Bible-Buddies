// The music, as notes: "C5" lasts one beat, "C5*2" two, "-" is a rest. Every melody except `lobby` is an old hymn, carol or
// spiritual whose tune is in the public domain. The arrangements are our own.
export const TUNES = {
  // Our own theme
  lobby: { bpm: 120, bar: 4, drums: true,
    mel: `G5*.5 E5*.5 G5*.5 A5*.5 G5 E5  F5*.5 E5*.5 D5*.5 E5*.5 C5 -  D5*.5 E5*.5 F5*.5 D5*.5 G5 E5  D5 B4*.5 D5*.5 C5 -
      G5*.5 E5*.5 G5*.5 A5*.5 G5 E5  F5*.5 E5*.5 D5*.5 E5*.5 C5 -  D5*.5 E5*.5 F5*.5 D5*.5 G5 E5  D5 B4*.5 D5*.5 C5 -
      A5 A5*.5 G5*.5 F5 A5  G5 G5*.5 F5*.5 E5 G5  F5 F5*.5 E5*.5 D5*.5 E5*.5 F5*.5 D5*.5  G5 A5*.5 B5*.5 C6 -
      G5*.5 E5*.5 G5*.5 A5*.5 G5 E5  F5*.5 E5*.5 D5*.5 E5*.5 C5 -  D5*.5 E5*.5 F5*.5 D5*.5 G5 E5  D5 B4*.5 D5*.5 C5 -`,
    ch: 'C F G C  C F G C  F C Dm G  C F G C' },
  // Joyful, Joyful, We Adore Thee (Beethoven)
  babel: { bpm: 126, bar: 4, drums: true,
    mel: `E5 E5 F5 G5  G5 F5 E5 D5  C5 C5 D5 E5  E5*1.5 D5*.5 D5*2  E5 E5 F5 G5  G5 F5 E5 D5  C5 C5 D5 E5  D5*1.5 C5*.5 C5*2
      D5 D5 E5 C5  D5 E5*.5 F5*.5 E5 C5  D5 E5*.5 F5*.5 E5 D5  C5 D5 G4*2  E5 E5 F5 G5  G5 F5 E5 D5  C5 C5 D5 E5  D5*1.5 C5*.5 C5*2`,
    ch: 'C G C G  C G C C  G C G G  C G C C' },
  // When the Saints Go Marching In (traditional)
  ark: { bpm: 152, bar: 4, drums: true,
    mel: `- C5 E5 F5  G5*4  - C5 E5 F5  G5*4  - C5 E5 F5  G5*2 E5*2  C5*2 E5*2  D5*4
      - E5 E5 D5  C5*3 C5  E5*2 G5 G5  G5 F5*3  -*2 E5 F5  G5*2 E5*2  C5*2 D5*2  C5*4`,
    ch: 'C C C C  C C C G  C C C F  F C G C' },
  // Go Down, Moses (spiritual)
  sea: { bpm: 116, bar: 4, drums: true,
    mel: `-*3 E4  C5 C5 B4 B4  C5 C5 A4 -  E4 E4 G#4 G#4  A4*3 E4  C5 C5 B4 B4  C5 C5 A4 -  E4 E4 G#4 G#4  A4*4
      A4*2 A4*2  D5*2 D5*2  E5 E5 D5 E5  D5 C5 A4*2  E4 E4 G#4 G#4  A4*4  -*4`,
    ch: 'Am Am Am E  Am Am Am E  Am Am Dm Am  Am E Am Am' },
  // Joshua Fit the Battle of Jericho (spiritual)
  jericho: { bpm: 112, bar: 4, drums: true,
    mel: `D5*.5 C#5*.5 D5*.5 E5*.5 F5*.5 F5*.5 G5  A5*.5 A5*.5 A5 -*2  G5*.5 G5*.5 G5 -*2  A5*.5 A5*.5 A5 -*2
      D5*.5 C#5*.5 D5*.5 E5*.5 F5*.5 F5*.5 G5  A5*.5 A5*.5 A5 - A5*.5 A5*.5  A5 G5 F5 E5  D5*4`,
    ch: 'Dm Dm C Dm  Dm Dm A Dm' },
  // A Mighty Fortress Is Our God (Martin Luther)
  giant: { bpm: 144, bar: 4, drums: true, up: 12,
    mel: `-*3 C5  C5 C5 G4*.5 A4*.5 B4  C5*.5 B4*.5 A4 G4 C5  B4 A4 G4 A4  F4*.5 E4*.5 D4 C4 C5
      C5 C5 G4*.5 A4*.5 B4  C5*.5 B4*.5 A4 G4 C5  B4 A4 G4 A4  F4*.5 E4*.5 D4 C4 C4  G4 A4 G4 F#4  G4*3 C4  G4 G4 A4 B4  C5*3 B4
      C5 B4 A4 A4  G4*3 A4  A4 G4 A4 F4  E4*3 C5  B4 A4 G4 A4  F4*.5 E4*.5 D4 C4*2`,
    ch: 'C  C*2 G*2 D*2 G*2 Em*2 C*2 G*2 C*2  C*2 G*2 D*2 G*2 Em*2 C*2 G*2 C*2  C*2 D*2 G*2 C*2 C*2 G*2 C*2 C*2  Am*2 D*2 G*2 G*2 Am*2 Dm*2 C*2 C*2  Em*2 C*2 G*2 C*2' },
  // Come, Thou Fount of Every Blessing (Nettleton)
  cord: { bpm: 144, bar: 3, drums: true,
    mel: `-*2 E5*.5 D5*.5  C5 C5 E5*.5 G5*.5  D5 D5 E5*.5 G5*.5  A5 G5 E5*.5 D5*.5  C5*2 E5*.5 D5*.5
      C5 C5 E5*.5 G5*.5  D5 D5 E5*.5 G5*.5  A5 G5 E5*.5 D5*.5  C5*2 G5*.5 A5*.5
      C6 C6 B5*.5 A5*.5  A5 G5 E5*.5 G5*.5  C6 C6 B5*.5 A5*.5  G5*2 E5*.5 D5*.5  C5 C5 E5*.5 G5*.5  D5 D5 E5*.5 G5*.5  A5 G5 E5*.5 D5*.5  C5*3`,
    ch: 'C C G F C  C G F C  F C F G  C G F C' },
  // Abide with Me (W. H. Monk)
  lions: { bpm: 92, bar: 4, soft: true,
    mel: `E5*2 E5 D5  C5*2 G5*2  A5 G5 G5 F5  E5*4  E5*2 F5 G5  A5*2 G5*2  F5 D5 E5 F#5  G5*4
      E5*2 E5 D5  C5*2 G5*2  G5 F5 F5 E5  D5*4  D5*2 E5 F5  E5 D5 C5 F5  E5*2 D5*2  C5*4`,
    ch: 'C C F C  C F D G  C Am Dm G  G C G C' },
  // Praise God, from Whom All Blessings Flow (Old Hundredth)
  feed: { bpm: 132, bar: 4, drums: true, up: 12,
    mel: `-*3 G4  G4 F#4 E4 D4  G4 A4 B4 B4  B4 B4 A4 G4  C5 B4 A4 G4  A4 B4 A4 G4  E4 F#4 G4 D5  B4 G4 A4 C5  B4 A4 G4*2`,
    ch: 'G  G*2 Em*2  G  G  D  D*2 G*2  Em*2 G*2  G*2 D*2  D*2 G*2' },
  // Adeste Fideles / O Come, All Ye Faithful (J. F. Wade)
  shepherds: { bpm: 116, bar: 4, soft: true, up: 12,
    mel: `-*3 G4  G4*2 D4 G4  A4*2 D4*2  B4 A4 B4 C5  B4*2 A4 G4  G4*2 F#4 E4  F#4 G4 A4 B4  F#4*2 E4*1.5 D4*.5  D4*3 -
      D5*2 C5 B4  C5*2 B4*2  A4 B4 G4 A4  F#4*1.5 E4*.5 D4 G4  G4 F#4 G4 A4  G4*2 D4 B4  B4 A4 B4 C5  B4*2 A4 B4  C5 B4 A4 G4  F#4*2 G4 C5  B4*2 A4*1.5 G4*.5  G4*3 -`,
    ch: 'G  G D G G Em*2 A*2 D D*2 A*2 D  G C*2 G*2 D D  G G G G*2 D*2 C*2 Am*2 D*2 C*2 G*2 D*2 G' },
  // Battle Hymn of the Republic (traditional tune)
  hands: { bpm: 116, bar: 4, drums: true,
    mel: `G4*.75 G4*.25 G4*.75 F4*.25 E4*.75 G4*.25 C5*.75 D5*.25  E5*.75 E5*.25 E5*.75 D5*.25 C5 C5*.75 B4*.25  A4*.75 A4*.25 A4*.75 B4*.25 C5*.75 B4*.25 C5*.75 A4*.25  G4*.75 A4*.25 G4*.75 E4*.25 G4*2
      G4*.75 G4*.25 G4*.75 F4*.25 E4*.75 G4*.25 C5*.75 D5*.25  E5*.75 E5*.25 E5*.75 D5*.25 C5*2  D5 D5 C5 B4  C5*3 -
      G4*1.5 F4*.5 E4*.75 G4*.25 C5*.75 D5*.25  E5*2 C5*2  A4*1.5 B4*.5 C5*.75 B4*.25 C5*.75 A4*.25  G4*2 E4*2  G4*1.5 F4*.5 E4*.75 G4*.25 C5*.75 D5*.25  E5*2 C5 C5  D5 D5 C5 B4  C5*3 -`,
    ch: 'C C F C  C Am Dm*2 G*2 C  C C F C  C Am Dm*2 G*2 C' },
  // Holy, Holy, Holy (J. B. Dykes)
  carmel: { bpm: 112, bar: 4, drums: true,
    mel: `C5 C5 E5 E5  G5*2 G5*2  A5*2 A5 A5  G5*2 E5*2  G5*1.5 G5*.5 G5 G5  C6*2 B5 G5  D5 G5 A5*1.5 G5*.5  G5*4
      C5 C5 E5 E5  G5*2 G5*2  A5*1.5 A5*.5 A5 A5  G5*2 G5*2  C6*2 G5 G5  A5*2 E5*2  F5 D5 D5*1.5 C5*.5  C5*4`,
    ch: 'C C F C  G C*2 G*2 G*2 D*2 G  C C F C  C F*2 Am*2 G C' },
  // Simple Gifts (Joseph Brackett)
  wall: { bpm: 120, bar: 4, drums: true,
    mel: `-*3 G4*.5 G4*.5  C5 C5*.5 D5*.5 E5*.5 C5*.5 E5*.5 F5*.5  G5 G5*.5 F5*.5 E5 D5*.5 C5*.5  D5 D5 D5 C5  D5*.5 E5*.5 D5*.5 B4*.5 G4 G4*.5 G4*.5
      C5 C5*.5 D5*.5 E5*.5 C5*.5 E5*.5 F5*.5  G5 G5*.5 F5*.5 E5 D5*.5 C5*.5  D5 D5 E5 E5*.5 D5*.5  C5 C5 C5*2
      G5*2 E5*1.5 D5*.5  E5*.5 F5*.5 E5*.5 D5*.5 C5 C5*.5 D5*.5  E5 E5*.5 F5*.5 G5 F5*.5 E5*.5  D5 G4 G4 G4
      C5 C5*.5 D5*.5 E5*.5 C5*.5 E5*.5 F5*.5  G5 G5*.5 F5*.5 E5 D5*.5 C5*.5  D5 D5 E5 E5*.5 D5*.5  C5 C5 C5*2`,
    ch: 'C  C C G G  C C G C  C C C G  C C G C' },
  // What a Friend We Have in Jesus (C. C. Converse)
  roof: { bpm: 104, bar: 4, drums: true,
    mel: `G5*1.5 E5*.5 A5*.5 G5*.5 E5*.5 D5*.5  C5*2 A4*2  G4*1.5 C5*.5 E5*.5 C5*.5 G5*.5 E5*.5  D5*4  G5*1.5 E5*.5 A5*.5 G5*.5 E5*.5 D5*.5  C5*2 A4*2  G4*1.5 C5*.5 E5*.5 D5*.5 C5*.5 B4*.5  C5*4
      D5*1.5 E5*.5 F5*.5 E5*.5 F5*.5 D5*.5  E5*2 G5*2  A5*1.5 A5*.5 G5*.5 E5*.5 F5*.5 E5*.5  D5*4  G5*1.5 E5*.5 A5*.5 G5*.5 E5*.5 D5*.5  C5*2 A4*2  G4*1.5 C5*.5 E5*.5 D5*.5 C5*.5 B4*.5  C5*4`,
    ch: 'C C*2 F*2 C G  C C*2 F*2 C*2 G*2 C  G C F*2 C*2 G  C C*2 F*2 C*2 G*2 C' },
  // Jesus Loves Me (William Bradbury)
  zacchaeus: { bpm: 126, bar: 4, drums: true,
    mel: `G5 E5 E5 D5  E5 G5 G5*2  A5 A5 C6 A5  A5 G5 G5*2  G5 E5 E5 D5  E5 G5 G5*2  A5 A5 G5 C5  E5 D5 C5*2
      G5*2 E5 G5  A5 C6*3  G5*2 E5 C5  E5 D5*3  G5*2 E5 G5  A5 C6*2 A5  G5 C5 E5*1.5 D5*.5  C5*4`,
    ch: 'C C F C  C C F*2 C*2 G*2 C*2  C F C G  C F C*2 G*2 C' },
  // Michael, Row the Boat Ashore (spiritual)
  jonah: { bpm: 122, bar: 4, drums: true,
    mel: `-*2 C5 E5  G5*1.5 E5*.5 G5 A5  G5*2 E5 G5  A5*2 G5*2  -*2 E5 G5  G5*1.5 E5*.5 F5 E5  D5*2 C5 D5  E5*2 D5*2  C5*2 -*2`,
    ch: 'C C C F*2 C*2 C C G C*2 G*2 C' },
  // The God of Abraham Praise (Leoni, traditional Hebrew)
  well: { bpm: 116, bar: 4, soft: true, up: 12,
    mel: `-*3 G#3  C#4 D#4 E4 F#4  G#4*3 E4  F#4 G#4 A4 B4  G#4*3 D#4  E4 F#4 G#4 A4  B4 D#4 E4 A4  G#4*2 F#4*2
      E4*3 E4  G#4 G#4 G#4 G#4  F#4*3 E4*.5 D#4*.5  C#4*.5 D#4*.5 E4*.5 F#4*.5 G#4 C#4  C#4 C4*2 G#3  C#4 D#4 E4 F#4  G#4 F#4*.5 G#4*.5 A4 G#4*.5 F#4*.5  E4*2 D#4*2
      C#4*3 -`,
    ch: 'G# C#*2 C#m*2 G#*2 C#m*2 C#m*2 B*2 E E*2 A*2 G#m*2 C#m*2 E*2 B*2 E E B A*2 C#m*2 G# C#m E*2 F#m*2 C#m*2 G#*2 C#m' },
  // Now Thank We All Our God (Johann Crüger)
  grain: { bpm: 126, bar: 4, drums: true, up: 12,
    mel: `-*2 G4*2  G4*1.5 G4*.5 A4 A4  G4*3 E4  F4 E4 D4 C4  B3*2 C4*2  G4*2 G4*1.5 G4*.5  A4 A4 G4*3 E4 F4 E4
      D4 C4 B3*2  C4*2 D4*2  D4*1.5 D4*.5 E4 E4  D4*3 D4  E4 G4 G4 F#4  G4*3 G4  A4 G4 F4 E4  F4*2 E4*2
      D4 C4 C4 B3  C4*4`,
    ch: 'C C*2 F*2 C Am*2 Dm*2 G*2 C*2 C F*2 C*2 C*2 F*2 Dm*2 G*2 C*2 G*2 G*2 C*2 G C G G*2 C*2 F*2 C*2 F*2 C*2 C*2 G*2' },
  // Guide Me, O Thou Great Jehovah (Cwm Rhondda, John Hughes)
  manna: { bpm: 116, bar: 4, drums: true,
    mel: `G4 A4 G4*1.5 C5*.5  C5*.5 B4*.5 C5*.5 D5*.5 E5 D5  E5 C5 A4 F5  E5 D5 C5*2  G4 A4 G4*1.5 C5*.5  C5*.5 B4*.5 C5*.5 D5*.5 E5 D5  E5 F5 G5 F5*.5 D5*.5  C5 B4 C5*2
      D5*1.5 E5*.5 F5 D5  E5*1.5 F5*.5 G5 E5  G5*1.5 G5*.5 G5*.5 G5*.5 G5*.5 G5*.5  G5*4  G5*1.5 F5*.5 E5*.5 G5*.5 F5*.5 D5*.5  C5 B4 C5*2`,
    ch: 'F*2 C*2 C*2 G*2 C*2 F*2 G*2 C*2 F*2 C*2 C*2 G*2 Am*2 F*2 G*2 C*2 G C C G C*2 F*2 G*2 C*2' },
  // How Firm a Foundation (Joseph Funk)
  gideon: { bpm: 138, bar: 4, drums: true,
    mel: `-*2 G4 A4  C5*2 A4 C5  G4*2 C5 D5  E5*2 D5 E5  G4*2 G4*2  C5*2 A4 C5  G4*2 C5 D5  E5*2 D5 D5
      C5*2 E5*2  G5*2 E5 G5  C5*2 C5 D5  E5*2 D5 E5  G4*2 G4*2  C5*2 A4 C5  G4*2 C5 D5  E5*2 D5 D5
      C5*2 -*2`,
    ch: 'C C*2 F*2 C C*2 G*2 G C*2 F*2 C*2 Am*2 C*2 G*2 C C Am*2 C*2 C*2 G*2 G C*2 F*2 C*2 Am*2 C*2 G*2 C' },
  // Whiter Than Snow (William G. Fischer)
  naaman: { bpm: 112, bar: 3, drums: true,
    mel: `-*2 G4  G4 C5 D5  E5*1.5 D5*.5 C5  D5 E5 D5  C5*2 G4  G4 C5 D5  E5*1.5 D5*.5 C5  D5 E5 D5
      C5*2 E5  G5 E5 C5  A4*.5 C5*.5 C5 C5  F5 F5 F5  E5*2 G4  G4 C5 E5  E5*1.5 D5*.5 C5  D5*1.5 C5*.5 D5
      C5*3  D5 D5 D5  D5*2 C5  E5 C5 A4  G4*2 G4  A4 C5 F5  E5*1.5 D5*.5 C5  D5*1.5 C5*.5 D5
      C5*2 -`,
    ch: 'C C C G C C C G C C F F C C C G C G G Am C F C G C' },
  // Savior, Like a Shepherd Lead Us (William Bradbury)
  sheep: { bpm: 112, bar: 4, drums: true, up: 12,
    mel: `E4 E4 E4*.5 D4*.5 E4*.5 F4*.5  G4 C5 G4 E4  D4 E4 F4*.5 A4*.5 G4*.5 F4*.5  E4*3 -  E4 E4 E4*.5 D4*.5 E4*.5 F4*.5  G4 C5 G4 E4  D4 E4 F4*.5 A4*.5 G4*.5 F4*.5  E4*3 G4*.5 G4*.5
      A4 C5*2 B4*.5 A4*.5  G4 E4*2 E4*.5 E4*.5  D4 A4 G4 F4  E4*3 G4*.5 G4*.5  A4 C5*2 B4*.5 A4*.5  G4 C5*2 C4*.5 D4*.5  E4 G4 F4*1.5 D4*.5  C4*3 -`,
    ch: 'C C G C C C G C F C G C F C C*2 G*2 C' },
  // All Glory, Laud, and Honor (Melchior Teschner)
  palm: { bpm: 138, bar: 4, drums: true,
    mel: `-*3 C4  G4 G4 A4 B4  C5*2 C5 E5  D5 C5 A4 B4  C5*3 C4  G4 G4 A4 B4  C5*2 C5 E5  D5 C5 A4 B4
      C5*3 C5  E5 E5 D5 C5  B4*2 B4 B4  C5 B4 A4 A4  G4*3 G4  E4 G4 A4 G4  G4 F4 E4 G4  F4 E4 D4 D4
      C4*3 -`,
    ch: 'C C*2 F*2 C C*2 Dm*2 C C*2 F*2 C C*2 Dm*2 C*2 F*2 Am*2 G*2 D*2 Em*2 Em*2 Am*2 G C*2 F*2 G*2 C*2 F*2 G*2 C' },
  // Jesus Christ Is Risen Today (Lyra Davidica)
  tomb: { bpm: 132, bar: 4, drums: true, up: 12,
    mel: `C4 E4 G4 C4  F4 A4 A4 G4  E4*.5 F4*.5 G4*.5 C4*.5 F4 E4*.5 F4*.5  E4 D4 C4*2  F4 G4 A4 G4  F4 E4 E4 D4  E4*.5 F4*.5 G4*.5 C4*.5 F4 E4*.5 F4*.5  E4 D4 C4*2
      B4 C5 D5 G4  C5 D5 E5*2  B4*.5 C5*.5 D5*.5 G4*.5 C5 B4*.5 C5*.5  B4 A4 G4*2  G4*.5 A4*.5 B4*.5 G4*.5 C5 E4  F4 A4 A4 G4  C5*.5 B4*.5 C5*.5 G4*.5 A4*.5 B4*.5 C5*.5 D5*.5  C5 B4 C5*2`,
    ch: 'C F*2 C*2 C*2 F*2 G*2 C*2 F C*2 G*2 C*2 F*2 G*2 C*2 G C G*2 C*2 D*2 G*2 G*2 C*2 F*2 C*2 C*2 Dm*2 C' },
  // To God Be the Glory (William H. Doane)
  fish: { bpm: 152, bar: 3, drums: true,
    mel: `-*2 G4  G4*2 A4*.5 B4*.5  C5 G4 C5  D5 G4 D5  E5*2 E5  F5 A4 F5  E5 C5 E5  E5 D5 A4
      D5*2 G4  G4*2 A4*.5 B4*.5  C5 G4 C5  D5 G4 D5  E5*2 E5  G5 F5 D5  C5 B4 C5  E5 E5 D5
      C5*2 E5*.75 F5*.25  G5*2 E5*.75 F5*.25  G5*2 G5*.75 E5*.25  C5 D5 E5  D5*2 D5*.75 E5*.25  F5*2 D5*.75 E5*.25  F5*2 F5*.5 C5*.5  G5 G5 F5
      E5*2 G4  G4*2 A4*.5 B4*.5  C5 G4 C5  D5 G4 D5  E5*2 E5  G5 F5 D5  C5 B4 C5  E5 E5 D5
      C5*2 -`,
    ch: 'C C C G C F C D G C C G C Dm C C C C C C G G G C C C C G C Dm C C C' },
  // Eternal Father, Strong to Save (Melita, J. B. Dykes)
  malta: { bpm: 108, bar: 4, drums: true, up: 12,
    mel: `-*3 C4  E4*1.5 E4*.5 G4 G4  A4 A4 G4 G4  C5 D5 B4 G4  G4 F#4 G4 D4  F4*1.5 F4*.5 E4 E4  G4*1.5 G4*.5 F#4 B4  G4 F#4 E4 A4
      G4 F#4 E4 E4  E4*1.5 E4*.5 F4 F4  F#4*1.5 F#4*.5 G4 G4  G4 A4 G4 E4  D4*1.5 C4*.5 C4 -`,
    ch: 'C C F*2 C*2 D*2 G*2 D*2 G*2 G*2 C*2 A*2 Bm*2 Em*2 Am*2 B*2 Em*2 C*2 F*2 D*2 G*2 C G*2 C*2' },
  // Amazing Grace (New Britain)
  end: { bpm: 100, bar: 3, soft: true,
    mel: `-*2 G4  C5*2 E5*.5 C5*.5  E5*2 D5  C5*2 A4  G4*2 G4  C5*2 E5*.5 C5*.5  E5*2 D5  G5*3  G5*2 E5
      G5*2 E5*.5 C5*.5  E5*2 D5  C5*2 A4  G4*2 G4  C5*2 E5*.5 C5*.5  E5*2 D5  C5*3  C5*3`,
    ch: 'C C C F C  C C G G  C C F C  C G C C' },
};

const STEP = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, B: 11 };
export const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const split = (s, unit) => s.trim().split(/\s+/).map(w => { const [n, len] = w.split('*'); return [n, len ? +len : unit]; });
// Turn a tune into { beats, notes: [{ at, len, midi }], chords: [{ at, len, root, third }] }, counted in beats.
export function read({ mel, ch, bar, up = 0 }) {
  const timed = list => { let at = 0; return list.map(([n, len]) => { const o = { n, at, len }; at += len; return o; }); };
  const m = timed(split(mel, 1)), c = timed(split(ch, bar)), end = l => l.at(-1).at + l.at(-1).len;
  return {
    beats: end(m), chordBeats: end(c),
    notes: m.filter(o => o.n !== '-').map(o => { const [, name, oct] = /^([A-G]#?)(\d)$/.exec(o.n); return { at: o.at, len: o.len, midi: 12 * (+oct + 1) + STEP[name] + up }; }),
    chords: c.map(o => { const [, name, minor] = /^([A-G]#?)(m?)$/.exec(o.n); return { at: o.at, len: o.len, root: STEP[name], third: minor ? 3 : 4 }; }),
  };
}

export const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 220, 196, 164.8, 146.8];   // every hero's own note; any mix is in tune
