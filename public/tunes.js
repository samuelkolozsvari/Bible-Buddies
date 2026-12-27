export const hz = midi => 440 * 2 ** ((midi - 69) / 12);
export const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 220, 196, 164.8, 146.8];   // every hero's own note; any mix is in tune
