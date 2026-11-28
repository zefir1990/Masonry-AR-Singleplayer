use mongodb::bson::{doc, DateTime};
use mongodb::{Collection, Database};

use crate::models::HeroDocument;

const COLLECTION_NAME: &str = "heroes";

#[derive(Debug, Clone)]
pub struct HeroRepository {
    collection: Collection<HeroDocument>,
}

impl HeroRepository {
    pub fn new(database: &Database) -> Self {
        Self {
            collection: database.collection(COLLECTION_NAME),
        }
    }

    pub async fn create(&self, private_uuid: &str, public_uuid: &str, balance: f64) -> Result<(), mongodb::error::Error> {
        let document = HeroDocument {
            private_uuid: private_uuid.to_string(),
            public_uuid: public_uuid.to_string(),
            creation_date: DateTime::now(),
            balance,
        };
        self.collection.insert_one(document).await?;
        Ok(())
    }

    pub async fn find_by_private_uuid(&self, private_uuid: &str) -> Result<Option<HeroDocument>, mongodb::error::Error> {
        let filter = doc! { "privateUuid": private_uuid };
        self.collection.find_one(filter).await
    }

    pub async fn find_by_public_uuid(&self, public_uuid: &str) -> Result<Option<HeroDocument>, mongodb::error::Error> {
        let filter = doc! { "publicUuid": public_uuid };
        self.collection.find_one(filter).await
    }

    pub async fn set_balance(&self, public_uuid: &str, balance: f64) -> Result<(), mongodb::error::Error> {
        let filter = doc! { "publicUuid": public_uuid };
        let update = doc! { "$set": { "balance": balance } };
        self.collection.update_one(filter, update).await?;
        Ok(())
    }
}
