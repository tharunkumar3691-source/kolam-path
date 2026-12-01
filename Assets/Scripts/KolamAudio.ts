/**
 * KolamAudio — plays the kolam cues from the grid. Plain class owned by KolamController.
 *
 * Owns: one AudioComponent per cue (so a chime can ring under the next one), LowLatency
 *   playback because every cue answers a pinch.
 * Must not: decide when cues play — the controller calls playDone/playFinish/playUndo.
 */
export class KolamAudio {
  private done: AudioComponent | null
  private finish: AudioComponent | null
  private undo: AudioComponent | null

  constructor(host: SceneObject, tracks: {done?: AudioTrackAsset; finish?: AudioTrackAsset; undo?: AudioTrackAsset}, volumes: {done: number; finish: number; undo: number}) {
    this.done = this.make(host, tracks.done, volumes.done)
    this.finish = this.make(host, tracks.finish, volumes.finish)
    this.undo = this.make(host, tracks.undo, volumes.undo)
  }

  playDone(): void {
    this.play(this.done)
  }
  playFinish(): void {
    this.play(this.finish)
  }
  playUndo(): void {
    this.play(this.undo)
  }

  private make(host: SceneObject, track: AudioTrackAsset | undefined, volume: number): AudioComponent | null {
    if (!track) return null
    const a = host.createComponent("Component.AudioComponent") as AudioComponent
    a.audioTrack = track
    a.volume = volume
    a.playbackMode = Audio.PlaybackMode.LowLatency
    return a
  }

  private play(a: AudioComponent | null): void {
    if (!a) return
    if (a.isPlaying()) a.stop(false)
    a.play(1)
  }
}
