"""
Run this ONCE after setting up your MySQL database to create the default admin.
Usage: cd backend && python seed.py

Default credentials:
  Admin:  username=admin    password=admin123
  User:   username=testuser password=user123
"""

import sys
sys.path.append(".")

from app.core.database import SessionLocal, engine, Base
from app.models.user import User, Role
from app.core.security import hash_password

Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # Create roles if not exist
    for role_name in ["admin", "user"]:
        if not db.query(Role).filter(Role.name == role_name).first():
            db.add(Role(name=role_name))
    db.commit()

    admin_role = db.query(Role).filter(Role.name == "admin").first()
    user_role = db.query(Role).filter(Role.name == "user").first()

    # Create default admin
    if not db.query(User).filter(User.username == "admin").first():
        db.add(User(
            username="admin",
            email="admin@example.com",
            hashed_password=hash_password("admin123"),
            role_id=admin_role.id,
        ))
        print("✅ Created admin user (username: admin, password: admin123)")

    # Create default test user
    if not db.query(User).filter(User.username == "testuser").first():
        db.add(User(
            username="testuser",
            email="testuser@example.com",
            hashed_password=hash_password("user123"),
            role_id=user_role.id,
        ))
        print("✅ Created test user (username: testuser, password: user123)")

    db.commit()
    print("✅ Database seeded successfully!")

except Exception as e:
    print(f"❌ Seed failed: {e}")
    db.rollback()
finally:
    db.close()
