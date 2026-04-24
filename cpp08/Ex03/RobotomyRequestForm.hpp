#ifndef ROBOTOMYREQUESTFORM_HPP
#define ROBOTOMYREQUESTFORM_HPP

#include "AForm.hpp"
#include <cstdlib>
#include <ctime>

class RobotomyRequestForm : public AForm {

    
public:

    RobotomyRequestForm(const RobotomyRequestForm& other);
    RobotomyRequestForm(const std::string& target);
    virtual void execute(const Bureaucrat& executor) const;

    static AForm* create(const std::string& target) {
        return new RobotomyRequestForm(target);
    }

private:
    std::string _target;
};

#endif