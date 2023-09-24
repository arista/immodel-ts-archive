pub struct Model {
    vals: [i32; 64]
}

impl Model {
    pub fn new() -> Model {
        let vals = [0; 64];
        Model {
            vals
        }
    }

    pub fn at(&self, index:usize) -> Val {
        Val {
            model: self,
            index,
        }
    }
}

pub struct Val<'a> {
    model: &'a Model,
    index: usize,
}

impl<'a> Val<'a> {
    pub fn get(&self) -> i32 {
        self.model.vals[self.index]
    }

    pub fn as_mut(&self, model: &'a mut Model) -> ValMut<'a> {
        ValMut {
            model,
            index: self.index,
        }
    }
}

pub struct ValMut<'a> {
    model: &'a mut Model,
    index: usize,
}

impl<'a> ValMut<'a> {
    pub fn get(&self) -> i32 {
        self.model.vals[self.index]
    }

    pub fn set(&mut self, val: i32) {
        self.model.vals[self.index] = val;
    }
}


/*
use std::rc::Rc;
use std::cell::RefCell;
use std::collections::HashMap;

pub struct Model {
    #[allow(non_snake_case)]
    User: UserEntitiesImpl
}

impl Model {
    pub fn new() -> Model {
        Model {
            #[allow(non_snake_case)]
            User: UserEntitiesImpl::new(),
        }
    }

    #[allow(non_snake_case)]
    pub fn User(&self) -> UserEntities {
        UserEntities {
            model: self
        }
    }
}

pub fn create_model() -> Model {
    Model::new()
}

pub struct UserImplProps {
    age: i32,
    married: bool,
}

pub struct UserImpl {
    props: UserImplProps
}

pub struct User<'a> {
    model: &'a Model,
    ptr: Rc<UserImpl>,
}

impl<'a> User<'a> {
    pub fn age(&self) -> i32 {
        self.ptr.props.age
    }

    pub fn married(&self) -> bool {
        self.ptr.props.married
    }
}

pub struct UserEntitiesImpl {
    by_age: Rc<RefCell<HashMap<i32, UserImpl>>>,
}

impl UserEntitiesImpl {
    pub fn new() -> UserEntitiesImpl {
        UserEntitiesImpl {
            by_age: Rc::new(RefCell::new(HashMap::new())),
        }
    }
}

pub struct UserEntities<'a> {
    model: &'a Model,
}

impl<'a> UserEntities<'a> {
    pub fn by_age(&self) -> Rc<RefCell<HashMap<i32, UserImpl>>> {
        self.model.User.by_age.clone()
    }
}
*/

/*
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
*/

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

