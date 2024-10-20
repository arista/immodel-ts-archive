export type UserCreateProps = {
  name: string
  age: number
  job?: string | null | undefined
}


export class UserEntity {
  _name: string
  _age: number
  _job: string | null

  constructor(props:UserCreateProps) {
    this._name = props.name
    this._age = props.age
    this._job = (props.job == null) ? null : props.job
  }

  get name(): string {
    return this._name
  }

  set name(val: string) {
    if (val != this._name) {
      this._name = val
    }
  }

  get age(): number {
    return this._age
  }

  set age(val: number) {
    if (val != this._age) {
      this._age = val
    }
  }

  get job(): string | null {
    return this._job
  }

  set job(val: string | null) {
    if (val != this._job) {
      this._job = val
    }
  }
}

export class UserEntities {
  byName = new Index_byName()
  byAge = new Index_byAge()
}




export class Index_byName {
  entries = new Map<IndexKey_byName, IndexEntry_byName>()
}

export class IndexKey_byName {
  constructor(public name: string) {
  }

  static from(entity: UserEntity) {
    return new IndexKey_byName(entity.name)
  }
}

export class IndexEntry_byName {
  constructor(public key: IndexKey_byName,
              public entity: UserEntity|null) {
  }
}




export class Index_byAge {
}

export class IndexKey_byAge {
  constructor(public age: number) {
  }

  static from(entity: UserEntity) {
    return new IndexKey_byAge(entity.age)
  }
}

export class IndexEntry_byAge {
  constructor(public key: IndexKey_byAge,
              public entity: UserEntity|null) {
  }
}
