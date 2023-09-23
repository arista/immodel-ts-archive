pub struct Model {
}

pub struct Entities {
}

pub mod entities {
    pub struct User {
    }

    pub struct Teacher {
    }

    pub mod signups {
        pub struct Application {
        }
    }
}

pub mod impls {
    #[allow(non_snake_case)]
    pub mod Model {
    }

    #[allow(non_snake_case)]
    pub mod Entities {
    }

    pub mod entities {
        #[allow(non_snake_case)]
        pub mod User {
        }

        #[allow(non_snake_case)]
        pub mod Teacher {
        }

        pub mod signups {
            #[allow(non_snake_case)]
            pub mod Application {
            }
        }
    }
}


/*
//--------------------------------------------------
// Model

pub trait Model {
    fn entities(&self) -> EntitiesRef;
}

pub struct ModelImpl {
    entities: EntitiesImpl
}

impl ModelImpl {
    pub fn create() -> ModelImpl {
        ModelImpl {
            entities: EntitiesImpl::create(),
        }
    }
}

impl Model for ModelImpl {
    fn entities(&self) -> EntitiesRef {
        EntitiesRef::create(self)
    }
}

//--------------------------------------------------
// Entities

use signups::signupsRef;
use signups::signupsImpl;

pub trait Entities {
    fn signups(&self) -> signupsRef;
}

pub struct EntitiesImpl {
    signups: signupsImpl
}

impl EntitiesImpl {
    pub fn create() -> EntitiesImpl {
        EntitiesImpl {
            signups: signupsImpl::create(),
        }
    }
}

pub struct EntitiesRef<'a> {
    model: &'a ModelImpl
}

impl<'a> EntitiesRef<'a> {
    pub fn create(model: &ModelImpl) -> EntitiesRef {
        EntitiesRef {
            model: model,
        }
    }
}

impl<'a> Entities for EntitiesRef<'a> {
    fn signups(&self) -> signupsRef {
        signupsRef::create(self.model)
    }
}

//--------------------------------------------------
// domain signups

pub mod signups {
    use super::ModelImpl;

    #[allow(non_camel_case_types)]
    pub trait signups {
    }

    #[allow(non_camel_case_types)]
    pub struct signupsImpl {
    }

    impl signupsImpl {
        pub fn create() -> signupsImpl {
            signupsImpl {
            }
        }
    }

    #[allow(non_camel_case_types)]
    pub struct signupsRef<'a> {
        model: &'a ModelImpl
    }

    impl<'a> signupsRef<'a> {
        pub fn create(model: &ModelImpl) -> signupsRef {
            signupsRef {
                model: model,
            }
        }
    }

    impl<'a> signups for signupsRef<'a> {
    }


    pub mod User {
    }
}
 */

