pub mod model {
    pub mod entities {
        use std::rc::Rc;
        use std::cell::RefCell;
        use super::impls;

        /*
        pub struct E1 {
            entity: Rc<RefCell<dyn T1>>
        }

        pub trait IE1 {
            fn p1(&self) -> i32;
        }

        impl IE1 for E1 {
            fn p1(&self) -> i32 {
                let entity = self.entity.as_ref().borrow();
                entity.p1()
            }
        }

        pub trait T1 {
            fn p1(&self) -> i32;
        }

        pub struct E1Props {
            p1: i32
        }

        impl T1 for E1Props {
            fn p1(&self) -> i32 {
                self.p1
            }
        }

        pub struct E2Props {
            p1_b: i32
        }

        impl T1 for E2Props {
            fn p1(&self) -> i32 {
                self.p1_b
            }
        }
        */
        
        
        pub struct E1 {
            entity: Rc<RefCell<dyn impls::E1::IEntity>>,
        }

        pub trait IE1 {
            fn p1(&self) -> i32;
            fn set_p1(&mut self, value: i32) -> ();
        }

        impl IE1 for E1 {
            fn p1(&self) -> i32 {
                let entity = self.entity.as_ref().borrow();
                entity.p1()
            }
            
            fn set_p1(&mut self, value: i32) -> () {
                let mut entity = self.entity.as_ref().borrow_mut();
                entity.set_p1(value)
            }
        }

        pub trait IE2: IE1 {
            fn p1(&self) -> i32;
            fn set_p1(&mut self, value: i32) -> ();
        }
    }
    
    pub mod impls {
        #[allow(non_snake_case)]
        pub mod E1 {
            pub struct EntityProps {
                p1: i32,
            }

            pub trait IEntity {
                fn p1(&self) -> i32;
                fn set_p1(&mut self, value: i32) -> ();
            }
            
            impl IEntity for EntityProps {
                fn p1(&self) -> i32 {
                    self.p1
                }
                
                fn set_p1(&mut self, value: i32) -> () {
                    self.p1 = value;
                }
            }
        }

        #[allow(non_snake_case)]
        pub mod E2 {
            use super::E1;
            
            pub struct EntityProps {
                superclass: E1::EntityProps,
                p2: i32,
            }

            pub trait IEntity: E1::IEntity {
                fn p2(&self) -> i32;
                fn set_p2(&mut self, value: i32) -> ();
            }
            
            impl IEntity for EntityProps {
                fn p2(&self) -> i32 {
                    self.p2
                }
                
                fn set_p2(&mut self, value: i32) -> () {
                    self.p2 = value;
                }
            }
            
            impl E1::IEntity for EntityProps {
                fn p1(&self) -> i32 {
                    self.superclass.p1()
                }
                
                fn set_p1(&mut self, value: i32) -> () {
                    self.superclass.set_p1(value);
                }
            }
        }
    }
}

/*
pub mod model {
    pub struct Model {
    }

    pub struct Entities {
    }

    pub mod entities {
        #[allow(non_snake_case)]
        pub mod User {
            pub struct Entity {
            }

            pub struct ConstructProps {
            }

            pub struct Entities {
            }

            pub mod indexes {
                pub mod by_name {
                }
            }

        }

        pub mod accounting {
            #[allow(non_snake_case)]
            pub mod Receivable {
            }
        }
    }

    pub mod domains {
        pub mod accounting {
            pub struct Domain {
            }

            pub mod domains {
                pub mod transactions {
                    pub struct Domain {
                    }
                }
            }
        }
    }

    pub mod model_impl {
        pub struct ModelImpl {
        }

        pub struct EntitiesImpl {
        }

        pub mod entities {
            #[allow(non_snake_case)]
            pub mod User {
            }
        }
    }
}

#[allow(unused_imports)]
use model::entities::User::Entity as User;
*/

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

