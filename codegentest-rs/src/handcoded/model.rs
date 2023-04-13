use super::entities::user;

pub struct Model {
    pub entities: ModelEntities,
}

pub struct ModelEntities {
    pub user: user::UserEntities,
}
