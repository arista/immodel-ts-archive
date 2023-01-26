// Generic representation of a key/value pair, typically returned by
// one of the Mapped "entries" iterators
export interface MapEntry<IK, V> {
  key: IK
  value: V
}
